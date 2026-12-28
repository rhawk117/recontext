import type { EngineInterface, On } from 'claude-code';

import { readCheckpoint, readText, readTexts } from '../core/checkpoint';
import { findCompactProblem, findTrimProblem, QUEUED } from '../core/requests';
import type { PendingAction } from '../core/requests';
import type { Settings } from '../core/settings';
import { planTrim, readFill } from './gauge';
import { writeCanResume, writeCheckpoint, writePending } from './state';

type ToolInput = Readonly<Record<string, unknown>>;

const FAILED = {
    result: 'recontext hit an internal error, so nothing was changed. Carry on with the task.',
};

const MAIN_ONLY = {
    result: 'This tool manages the main conversation only. Finish your task and report back.',
};

const INCOMPLETE_CHECKPOINT =
    'Not saved: goal, state and next must each hold some text.';

const MISSING_NEXT = 'Not queued: next must say what you will do next.';

const CHECKPOINT_PROPERTIES = {
    goal: {
        type: 'string',
        description: 'What the user asked for.',
    },
    constraints: {
        type: 'array',
        items: { type: 'string' },
        description:
            "Every limit, rule and correction the user or the project's files gave, in their own words, each with where it came from.",
    },
    state: {
        type: 'string',
        description:
            'What is done, the command or file that proves each part of it, and the exact change each unfinished edit still needs.',
    },
    facts: {
        type: 'array',
        items: { type: 'string' },
        description:
            'What a summary would lose: decisions with their reasons, approaches that failed and why, exact error messages, file paths with line numbers.',
    },
    next: {
        type: 'string',
        description: 'The next concrete step.',
    },
};

const CHECKPOINT_SCHEMA = {
    type: 'object',
    properties: CHECKPOINT_PROPERTIES,
    required: ['goal', 'constraints', 'state', 'facts', 'next'],
};

const TRIM_SCHEMA = {
    type: 'object',
    properties: {
        next: CHECKPOINT_PROPERTIES.next,
        keep: {
            type: 'array',
            items: { type: 'string' },
            description:
                'Results to leave alone: text from the call that made them, such as a file path or part of a command.',
        },
    },
    required: ['next'],
};

async function registerCheckpoint($: EngineInterface): Promise<void> {
    await $.tool.register({
        name: 'checkpoint',
        description:
            "Save your working state outside the context window. The latest checkpoint is put back word for word after any compaction, beside the user's own messages. Each one replaces the last.",
        inputSchema: CHECKPOINT_SCHEMA,
        isDeferred: false,
    });
}

async function registerRoomTools($: EngineInterface): Promise<void> {
    await $.tool.register({
        name: 'trim',
        description:
            'Clear old, large tool results from your context without a summary. Recent results, errors and all messages stay. Runs when your turn ends, then resumes you.',
        inputSchema: TRIM_SCHEMA,
        isDeferred: false,
    });
    await $.tool.register({
        name: 'compact',
        description:
            "Save a checkpoint and compact the conversation at a moment you choose. Runs when your turn ends, then resumes you with the checkpoint and the user's own messages put back.",
        inputSchema: CHECKPOINT_SCHEMA,
        isDeferred: false,
    });
}

async function queue(
    $: EngineInterface,
    action: PendingAction,
): Promise<string> {
    await writePending($, action);

    return QUEUED;
}

async function runCheckpoint(
    $: EngineInterface,
    input: ToolInput,
): Promise<string> {
    const checkpoint = readCheckpoint(input);

    if (checkpoint === null) {
        return INCOMPLETE_CHECKPOINT;
    }

    await writeCheckpoint($, checkpoint);

    return 'Saved.';
}

async function runTrim(
    $: EngineInterface,
    input: ToolInput,
    settings: Settings,
): Promise<string> {
    const next = readText(input['next']);
    const keep = readTexts(input['keep']);

    if (next === null) {
        return MISSING_NEXT;
    }

    const fill = await readFill($);
    const trim = await planTrim($, { keepRecent: settings.keepRecent, keep });
    const problem = findTrimProblem({ fill, trim }, settings);

    return problem ?? queue($, { kind: 'trim', next, keep });
}

async function runCompact(
    $: EngineInterface,
    input: ToolInput,
    settings: Settings,
): Promise<string> {
    const checkpoint = readCheckpoint(input);

    if (checkpoint === null) {
        return INCOMPLETE_CHECKPOINT;
    }

    await writeCheckpoint($, checkpoint);

    const fill = await readFill($);
    const problem = findCompactProblem(fill, settings);

    return problem ?? queue($, { kind: 'compact', next: checkpoint.next });
}

export function registerTools(on: On, settings: Settings): void {
    on('session.start', async ($, e, next) => {
        await writeCanResume($, e.isInteractive);
        await registerCheckpoint($);

        if (e.isInteractive) {
            await registerRoomTools($);
        }

        return next(e);
    });

    on('tool.call', { tool: 'mcp__recontext__checkpoint' }, async ($, e) =>
        e.agentId == null ? { result: await runCheckpoint($, e) } : MAIN_ONLY,
    ).catch(() => FAILED);

    on('tool.call', { tool: 'mcp__recontext__trim' }, async ($, e) =>
        e.agentId == null
            ? { result: await runTrim($, e, settings) }
            : MAIN_ONLY,
    ).catch(() => FAILED);

    on('tool.call', { tool: 'mcp__recontext__compact' }, async ($, e) =>
        e.agentId == null
            ? { result: await runCompact($, e, settings) }
            : MAIN_ONLY,
    ).catch(() => FAILED);
}
