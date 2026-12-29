import { mock } from 'claude-code/testing';
import type { MockClock } from 'claude-code/testing';
import type {
    ContextCategory,
    ModelUsage,
    On,
    SessionContextBreakdown,
    SessionCost,
    SessionMessage,
} from 'claude-code';

const MESSAGE_TOKENS_AFTER = 10_000;

export const REFUSAL = 'not now';

export const CLEAR = {
    tool: 'mcp__recontext__clear',
    note: 'Cause found. Next: patch auth.ts',
} as const;

interface Situation {
    readonly tokens: number;
}

interface Ledger {
    cost: SessionCost;
    model: string;
    lastRequest: ModelUsage | null;
    readonly breakdowns: string[];
}

interface Host {
    readonly ledger: Ledger;
    readonly clock: MockClock;
    readonly context: { tokens: number | null; startedAt: number };
    readonly reminders: readonly string[];
    readonly prompts: readonly string[];
    readonly notes: readonly string[];
    readonly loaded: readonly string[];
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

function categoryOf(id: 'system_prompt' | 'messages'): ContextCategory {
    return {
        id,
        name: id,
        tokens: 30_000,
        color: 'inactive',
        isDeferred: false,
        kind: 'used',
    };
}

const BREAKDOWN: SessionContextBreakdown = {
    categories: [categoryOf('system_prompt'), categoryOf('messages')],
    totalTokens: 60_000,
    maxTokens: 400_000,
    rawMaxTokens: 400_000,
    autocompactSource: 'auto',
    percentage: 0,
    gridRows: [],
    model: 'claude-opus-5-6',
    memoryFiles: [],
    mcpTools: [],
    agents: [],
    isAutoCompactEnabled: true,
    apiUsage: null,
};

export function fakeHost(on: On, { tokens }: Situation): Host {
    const context: Host['context'] = { tokens, startedAt: 0 };
    const ledger: Ledger = {
        cost: { usd: 0 },
        model: 'claude-opus-5-6',
        lastRequest: null,
        breakdowns: [],
    };
    const reminders: string[] = [];
    const prompts: string[] = [];
    const notes: string[] = [];
    const loaded: string[] = [];
    const instructions: string[] = [];
    const tools: string[] = [];
    const clock = mock.clock(on);

    mock.store(on);
    on('session.start', () => ({ cwd: '/work' }));
    on('tool.register', (_api, e) => {
        tools.push(e.name);

        return { value: { tool: `mcp__recontext__${e.name}` } };
    });
    on('session.usage', (_api, e) => {
        const size = context.tokens === null ? {} : { tokens: context.tokens };
        const { cost, model, lastRequest: apiUsage } = ledger;
        const breakdown = { ...BREAKDOWN, model, apiUsage };
        const asked = e.breakdown == null ? {} : { breakdown };

        ledger.breakdowns.push(e.breakdown ?? 'none');

        return {
            value: {
                startedAt: context.startedAt,
                context: { ...size, window: 400_000, ...asked },
                rateLimits: [],
                cost,
                promptCache: { isWarm: true, ttl: '1h' },
            },
        };
    });
    on('session.info', () => ({ value: { transcriptPath: '/old.jsonl' } }));
    on('session.load', (_api, e) => {
        loaded.push(...(e.messages ?? []).map(({ text }) => text));

        return { skip: REFUSAL };
    });
    on('tool.call', () => ({ result: 'ok' }));
    on('classic.PostToolBatch', () => ({}));
    on('turn.start', (_api, e) => ({ turnId: e.turnId }));
    on('turn.complete', () => ({ text: '' }));
    on('session.state', (_api, e) => ({ status: e.status }));
    on('ui.toast', () => ({ value: undefined }));
    on('command.register', (_api, e) => ({ value: { command: e.name } }));
    on('prompt.submit', (_api, e) => {
        prompts.push(e.text);
        reminders.push(...(e.context ?? []));

        return { text: e.text };
    });
    on('session.append', { door: 'note' }, (_api, e, next) => {
        notes.push(JSON.stringify(e.message.content));

        return next(e);
    });
    on('session.compact', (_api, e) => {
        instructions.push(e.instructions ?? '');
        context.tokens = null;

        return { messages: [SUMMARY], tokensAfter: MESSAGE_TOKENS_AFTER };
    });

    return {
        clock,
        context,
        ledger,
        reminders,
        prompts,
        notes,
        loaded,
        instructions,
        tools,
    };
}
