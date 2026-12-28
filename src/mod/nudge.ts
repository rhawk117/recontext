import type { EngineInterface, PromptSubmitInput } from 'claude-code';

import { isHigher, levelOf } from '../core/fill';
import type { Fill } from '../core/fill';
import { composeNudge, isHintDue, NEW_WORK } from '../core/nudge';
import type { Situation } from '../core/nudge';
import type { Settings } from '../core/settings';
import { isFromUser } from '../core/words';
import { planTrim, readFill } from './gauge';
import {
    readCanResume,
    readHintedAt,
    replaceLevel,
    writeHintedAt,
} from './state';

async function describeSituation(
    $: EngineInterface,
    fill: Fill,
    settings: Settings,
): Promise<Situation> {
    const options = { keepRecent: settings.keepRecent, keep: [] };

    return {
        fill,
        trim: await planTrim($, options),
        canResume: await readCanResume($),
    };
}

export async function findNudge(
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

export async function findHint(
    $: EngineInterface,
    prompt: PromptSubmitInput,
): Promise<string | null> {
    const isNewTurn =
        isFromUser(prompt.origin.kind) &&
        prompt.command == null &&
        prompt.turnId == null;

    if (!isNewTurn || !(await readCanResume($))) {
        return null;
    }

    const fill = await readFill($);

    if (fill === null || !isHintDue(fill.tokens, await readHintedAt($))) {
        return null;
    }

    await writeHintedAt($, fill.tokens);

    return NEW_WORK;
}
