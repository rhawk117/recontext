import { mock } from 'claude-code/testing';
import type { MockClock, Plugin } from 'claude-code/testing';
import type { On, SessionMessage } from 'claude-code';

const MESSAGE_TOKENS_AFTER = 10_000;

export const CHECKPOINT = {
    goal: 'Fix the login test',
    constraints: ['Leave the API alone (user)'],
    state: 'Cause found',
    facts: ['Mocking the clock failed'],
    next: 'Patch auth.ts',
};

interface Situation {
    readonly tokens: number;
    readonly variables?: Readonly<Record<string, string>>;
}

interface Host {
    readonly clock: MockClock;
    readonly context: { tokens: number | null };
    readonly hints: readonly string[];
    readonly prompts: readonly string[];
    readonly notes: readonly string[];
    readonly summarized: readonly string[];
    readonly instructions: readonly string[];
    readonly tools: readonly string[];
}

export const SUMMARY: SessionMessage = {
    role: 'user',
    text: 'What happened so far.',
    toolUses: [],
};

export const SESSION = {
    surface: 'terminal',
    isInteractive: true,
    cwd: '/work',
} as const;

export const TYPED = {
    text: 'Fix the login test, and do not rename anything',
    wait: false,
    origin: { kind: 'composer' },
} as const;

export const STEP = {
    tool_calls: [
        {
            tool_name: 'Bash',
            tool_input: { command: 'ls' },
            tool_use_id: 'bash-1',
            tool_response: 'ok',
        },
    ],
};

const TRANSCRIPT_SOURCE: Plugin = {
    name: 'transcript-source',
    tier: 'prepend',
    register(on) {
        on('session.compact', async ($, e, next) => {
            const messages = await $.session.messages();

            return next({ ...e, messages });
        });
    },
};

export const OWN_COMPACTION = { plugins: [TRANSCRIPT_SOURCE] };

export function fakeHost(on: On, { tokens, variables = {} }: Situation): Host {
    const context: Host['context'] = { tokens };
    const hints: string[] = [];
    const prompts: string[] = [];
    const notes: string[] = [];
    const summarized: string[] = [];
    const instructions: string[] = [];
    const tools: string[] = [];
    const clock = mock.clock(on);

    mock.store(on);
    mock.env(on, variables);
    on('session.start', () => ({ cwd: '/work' }));
    on('tool.register', (_api, e) => {
        tools.push(e.name);

        return { value: { tool: `mcp__recontext__${e.name}` } };
    });
    on('session.usage', () => {
        const size = context.tokens === null ? {} : { tokens: context.tokens };

        return {
            value: {
                startedAt: 0,
                context: { ...size, window: 100_000 },
                rateLimits: [],
            },
        };
    });
    on('session.messages', () => ({ value: [SUMMARY] }));
    on('tool.call', () => ({ result: 'ok' }));
    on('classic.PostToolBatch', () => ({}));
    on('turn.start', (_api, e) => ({ turnId: e.turnId }));
    on('turn.complete', () => ({ text: '' }));
    on('session.state', (_api, e) => ({ status: e.status }));
    on('ui.toast', () => ({ value: undefined }));
    on('command.register', (_api, e) => ({ value: { command: e.name } }));
    on('prompt.submit', (_api, e) => {
        prompts.push(e.text);
        hints.push(...(e.context ?? []));

        return { text: e.text };
    });
    on('session.append', { door: 'note' }, (_api, e, next) => {
        notes.push(JSON.stringify(e.message.content));

        return next(e);
    });
    on('session.compact', (_api, e, next) => {
        summarized.push(next.origin.plugin);
        instructions.push(e.instructions ?? '');
        context.tokens = null;

        return { messages: [SUMMARY], tokensAfter: MESSAGE_TOKENS_AFTER };
    });

    return {
        clock,
        context,
        hints,
        prompts,
        notes,
        summarized,
        instructions,
        tools,
    };
}
