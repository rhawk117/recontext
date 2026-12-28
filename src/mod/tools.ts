import type { EngineInterface, On } from 'claude-code';

import { QUEUED } from '../core/actions';
import { findLevel } from '../core/context/fill';
import { findTrimProblem } from '../core/context/trim_policy';
import { readTexts } from '../core/input';
import type { Fields } from '../core/input';
import { readCheckpoint } from '../core/memory/checkpoint';
import type { Settings } from '../core/settings';
import { queueAction } from './actions';
import { measureFill, planTrimNow, setCanResume } from './context';
import { registerCommand } from './counts';
import { saveCheckpoint } from './memory';
import { CHECKPOINT_SPEC, COMPACT_SPEC, TRIM_SPEC } from './tool_specs';

const FAILED = {
    result: 'recontext hit an internal error, so nothing was changed. Carry on with the task.',
};

const MAIN_ONLY = {
    result: 'This tool manages the main conversation only. Finish your task and report back.',
};

const INCOMPLETE_CHECKPOINT =
    'Not saved: goal, state and next must each hold some text.';

async function answerCheckpoint(
    $: EngineInterface,
    input: Fields,
): Promise<string> {
    const checkpoint = readCheckpoint(input);

    if (checkpoint === null) {
        return INCOMPLETE_CHECKPOINT;
    }

    await saveCheckpoint($, checkpoint);

    return 'Saved.';
}

async function answerCompact(
    $: EngineInterface,
    input: Fields,
): Promise<string> {
    const checkpoint = readCheckpoint(input);

    if (checkpoint === null) {
        return INCOMPLETE_CHECKPOINT;
    }

    await saveCheckpoint($, checkpoint);
    await queueAction($, { kind: 'compact' });

    return QUEUED;
}

async function answerTrim(
    $: EngineInterface,
    input: Fields,
    settings: Settings,
): Promise<string> {
    const keep = readTexts(input['keep']);
    const fill = await measureFill($);
    const problem = findTrimProblem({
        plan: await planTrimNow($, { keepRecent: settings.keepRecent, keep }),
        fill,
        level: findLevel(fill, settings),
    });

    if (problem !== null) {
        return problem;
    }

    await queueAction($, { kind: 'trim', keep });

    return QUEUED;
}

export function registerTools(on: On, settings: Settings): void {
    on('session.start', async ($, e, next) => {
        await setCanResume($, e.isInteractive);
        await registerCommand($);
        await $.tool.register({ ...CHECKPOINT_SPEC, name: 'checkpoint' });

        if (e.isInteractive) {
            await $.tool.register({ ...TRIM_SPEC, name: 'trim' });
            await $.tool.register({ ...COMPACT_SPEC, name: 'compact' });
        }

        return next(e);
    });

    on('tool.call', { tool: 'mcp__recontext__checkpoint' }, async ($, e) => {
        if (e.agentId != null) {
            return MAIN_ONLY;
        }

        return { result: await answerCheckpoint($, e) };
    }).catch(() => FAILED);

    on('tool.call', { tool: 'mcp__recontext__compact' }, async ($, e) => {
        if (e.agentId != null) {
            return MAIN_ONLY;
        }

        return { result: await answerCompact($, e) };
    }).catch(() => FAILED);

    on('tool.call', { tool: 'mcp__recontext__trim' }, async ($, e) => {
        if (e.agentId != null) {
            return MAIN_ONLY;
        }

        return { result: await answerTrim($, e, settings) };
    }).catch(() => FAILED);
}
