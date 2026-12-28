import type { EngineInterface, On } from 'claude-code';

import { isHigher, levelOf } from '../core/fill';
import type { Fill } from '../core/fill';
import { composeNudge } from '../core/nudge';
import type { Situation } from '../core/nudge';
import type { Settings } from '../core/settings';
import { planTrim, readFill, refreshLimit } from './gauge';
import {
    readCanResume,
    readSavedCheckpoint,
    replaceLevel,
    writePending,
} from './state';

async function describeSituation(
    $: EngineInterface,
    fill: Fill,
    settings: Settings,
): Promise<Situation> {
    const options = { keepRecent: settings.keepRecent, keep: [] };
    const checkpoint = await readSavedCheckpoint($);

    return {
        fill,
        trim: await planTrim($, options),
        hasCheckpoint: checkpoint !== null,
        canResume: await readCanResume($),
    };
}

async function findNudge(
    $: EngineInterface,
    settings: Settings,
): Promise<string | null> {
    const fill = await readFill($);

    if (fill === null) {
        return null;
    }

    const level = levelOf(fill, settings);
    const previous = await replaceLevel($, level);

    if (level === 'calm' || !isHigher(level, previous)) {
        return null;
    }

    const situation = await describeSituation($, fill, settings);

    return composeNudge(level, situation);
}

export function registerNudge(on: On, settings: Settings): void {
    on('turn.start', async ($, e, next) => {
        if (e.agentId == null) {
            await writePending($, null);
            await refreshLimit($);
        }

        return next(e);
    });

    on('tool.call', async ($, e, next) => {
        const answer = await next(e);

        if (e.agentId != null || answer.deny != null) {
            return answer;
        }

        const nudge = await findNudge($, settings);

        return nudge === null
            ? answer
            : { ...answer, context: [...(answer.context ?? []), nudge] };
    }).catch((_api, e, next) => next(e));
}
