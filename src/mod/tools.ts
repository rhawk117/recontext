import type { EngineInterface, On } from 'claude-code';

import { QUEUED } from '../core/actions';
import { JUST_COMPACTED } from '../core/context/growth';
import type { Fields } from '../core/input';
import { readCheckpoint } from '../core/memory/checkpoint';
import { queueAction } from './actions';
import { hasJustCompacted, readContext, setCanResume } from './context';
import { registerCommand } from './counts';
import { saveCheckpoint } from './memory';
import { loadToolUse } from './tool_loading';
import { CHECKPOINT_SPEC, COMPACT_SPEC } from './tool_specs';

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

    const [reading] = await Promise.all([
        readContext($),
        saveCheckpoint($, checkpoint),
    ]);

    const { session } = reading;

    if (hasJustCompacted(reading)) {
        queueAction({ task: 'resume', session });

        return JUST_COMPACTED;
    }

    queueAction({ task: 'compact', session });

    return QUEUED;
}

async function registerSpecs(
    $: EngineInterface,
    isInteractive: boolean,
): Promise<void> {
    if (!isInteractive) {
        return;
    }

    await Promise.all([
        $.tool.register({ ...CHECKPOINT_SPEC, name: 'checkpoint' }),
        $.tool.register({ ...COMPACT_SPEC, name: 'compact' }),
    ]);
}

export function registerTools(on: On): void {
    on('session.start', async ($, e, next) => {
        setCanResume(e.isInteractive);
        await Promise.all([
            registerSpecs($, e.isInteractive),
            registerCommand($),
            loadToolUse($),
        ]);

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
}
