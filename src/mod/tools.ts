import type { EngineInterface, On } from 'claude-code';

import { QUEUED } from '../core/actions';
import { JUST_FREED } from '../core/context/growth';
import { readText } from '../core/input';
import { queueAction } from './actions';
import { isJustFreedIn, readContext, setCanResume } from './context';
import { registerCommand } from './counts';
import { loadToolUse } from './tool_loading';
import { CLEAR_SPEC } from './tool_specs';

const FAILED = {
    result: 'recontext hit an internal error, so nothing was changed. Carry on with the task.',
};

const MAIN_ONLY = {
    result: 'This tool manages the main conversation only. Finish your task and report back.',
};

const EMPTY_NOTE = 'Nothing was cleared: the note must hold some text.';

async function answerClear(
    $: EngineInterface,
    input: unknown,
): Promise<string> {
    const note = readText(input);

    if (note === null) {
        return EMPTY_NOTE;
    }

    const reading = await readContext($);
    const { session } = reading;

    if (isJustFreedIn(reading)) {
        queueAction({ task: 'resume', session });

        return JUST_FREED;
    }

    queueAction({ task: 'clear', session, note });

    return QUEUED;
}

async function registerSpec(
    $: EngineInterface,
    isInteractive: boolean,
): Promise<void> {
    if (isInteractive) {
        await $.tool.register(CLEAR_SPEC);
    }
}

export function registerTools(on: On): void {
    on('session.start', async ($, e, next) => {
        setCanResume(e.isInteractive);
        await Promise.all([
            registerSpec($, e.isInteractive),
            registerCommand($),
            loadToolUse($),
        ]);

        return next(e);
    });

    on('tool.call', { tool: 'mcp__recontext__clear' }, async ($, e) => {
        if (e.agentId != null) {
            return MAIN_ONLY;
        }

        return { result: await answerClear($, e['note']) };
    }).catch(() => FAILED);
}
