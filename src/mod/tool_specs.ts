import type { RegisteredToolSpec } from 'claude-code';

type ToolSpec = Omit<RegisteredToolSpec, 'name'>;

const CHECKPOINT_INPUT = {
    type: 'object',
    properties: {
        goal: { type: 'string', description: 'What the user asked for.' },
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
        next: { type: 'string', description: 'The next concrete step.' },
    },
    required: ['goal', 'constraints', 'state', 'facts', 'next'],
};

const TRIM_INPUT = {
    type: 'object',
    properties: {
        keep: {
            type: 'array',
            items: { type: 'string' },
            description:
                'Results to leave alone: text from the call that made them, such as a file path or part of a command.',
        },
    },
};

export const CHECKPOINT_SPEC: ToolSpec = {
    description:
        "Save your working state outside the context window. After any compaction the latest one is put back word for word, beside the user's own messages. If you worked on after saving it, only its constraints and facts are put back. Each one replaces the last.",
    inputSchema: CHECKPOINT_INPUT,
    isDeferred: false,
};

export const TRIM_SPEC: ToolSpec = {
    description:
        'Clear old, large tool results from your context without a summary. Recent results, errors and all messages stay. Runs after your turn ends, then resumes you.',
    inputSchema: TRIM_INPUT,
    isDeferred: false,
};

export const COMPACT_SPEC: ToolSpec = {
    description:
        "Save a checkpoint and compact the conversation at a moment you choose. The best moment is between separate pieces of work, because each compaction rewrites the prompt cache. Runs after your turn ends, then resumes you with the checkpoint and the user's own messages put back.",
    inputSchema: CHECKPOINT_INPUT,
    isDeferred: false,
};
