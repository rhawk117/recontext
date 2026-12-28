import { describe, expect, mock, test } from 'claude-code/testing';
import type { MockClock, Plugin } from 'claude-code/testing';
import type { EventOf, On, SessionMessage } from 'claude-code';

const LONG_RESULT = 'x'.repeat(80_000);

const CHECKPOINT = {
    goal: 'Fix the login test',
    constraints: ['Leave the API alone (user)'],
    state: 'Cause found',
    facts: ['Mocking the clock failed'],
    next: 'Patch auth.ts',
};

const INTERRUPTED_TURN = {
    turnId: 'turn-1',
    reason: 'aborted',
    answer: '',
    durationMs: 0,
    isAborted: true,
} as const;

interface Host {
    readonly clock: MockClock;
    readonly prompts: readonly string[];
    readonly notes: readonly string[];
    readonly summarized: readonly string[];
    readonly instructions: readonly string[];
}

function transcript(): SessionMessage[] {
    return ['a', 'b', 'c'].flatMap((name): SessionMessage[] => [
        {
            role: 'assistant',
            text: '',
            toolUses: [
                {
                    tool_use_id: name,
                    tool: 'Read',
                    input: { file_path: `${name}.ts` },
                },
            ],
        },
        {
            role: 'user',
            text: '',
            toolUses: [],
            toolResults: [
                { tool_use_id: name, text: LONG_RESULT, isError: false },
            ],
        },
    ]);
}

function fakeHost(on: On, tokens: number): Host {
    const prompts: string[] = [];
    const notes: string[] = [];
    const summarized: string[] = [];
    const instructions: string[] = [];
    const clock = mock.clock(on);

    mock.store(on);
    on('session.start', () => ({ cwd: '/work' }));
    on('tool.register', (_api, e) => ({
        value: { tool: `mcp__recontext__${e.name}` },
    }));
    on('session.usage', () => ({
        value: {
            startedAt: 0,
            context: { tokens, window: 100_000 },
            rateLimits: [],
        },
    }));
    on('session.messages', () => ({ value: transcript() }));
    on('tool.call', () => ({ result: 'ok' }));
    on('classic.PostToolBatch', () => ({}));
    on('turn.start', (_api, e) => ({ turnId: e.turnId }));
    on('turn.complete', () => ({ text: '' }));
    on('session.state', (_api, e) => ({ status: e.status }));
    on('ui.toast', () => ({ value: undefined }));
    on('command.register', (_api, e) => ({ value: { command: e.name } }));
    on('prompt.submit', (_api, e) => {
        prompts.push(e.text);

        return { text: e.text };
    });
    on('session.append', { door: 'note' }, (_api, e, next) => {
        notes.push(JSON.stringify(e.message.content));

        return next(e);
    });
    on('session.compact', (_api, e, next) => {
        summarized.push(next.origin.plugin);
        instructions.push(e.instructions ?? '');

        return { messages: e.messages };
    });

    return { clock, prompts, notes, summarized, instructions };
}

const SESSION = {
    surface: 'terminal',
    isInteractive: true,
    cwd: '/work',
} as const;

const TYPED = {
    text: 'Fix the login test, and do not rename anything',
    wait: false,
    origin: { kind: 'composer' },
} as const;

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

const OPTIONS = {
    plugins: [TRANSCRIPT_SOURCE],
    options: { keepRecent: 1 },
};

const STEP = {
    tool_calls: [
        {
            tool_name: 'Bash',
            tool_input: { command: 'ls' },
            tool_use_id: 'bash-1',
            tool_response: 'ok',
        },
    ],
};

const REFUSAL: EventOf['session.append'] = {
    door: 'tool-result',
    uuid: 'row-1',
    origin: { kind: 'tool', tool: 'Write' },
    message: {
        type: 'user',
        role: 'user',
        content: [
            {
                type: 'tool_result',
                tool_use_id: 'write-1',
                is_error: true,
                content: 'To tell you how to proceed, the user said:\nuse pnpm',
            },
        ],
    },
};

function historyOf(...tools: readonly string[]): SessionMessage[] {
    return tools.map((tool) => ({
        role: 'assistant',
        text: '',
        toolUses: [{ tool_use_id: tool, tool, input: { ...CHECKPOINT } }],
    }));
}

describe('recontext', () => {
    test('nudges once per level, after a step', async ($, on) => {
        fakeHost(on, 90_000);
        await $.session.start(SESSION);

        const first = await $.classic.PostToolBatch(STEP);
        const second = await $.classic.PostToolBatch(STEP);

        expect(first.additionalContext?.[0]).toContain(
            'mcp__recontext__compact',
        );
        expect(second.additionalContext).toBeUndefined();
    });

    test('stays quiet while there is room', async ($, on) => {
        fakeHost(on, 60_000);
        await $.session.start(SESSION);

        const answer = await $.classic.PostToolBatch(STEP);

        expect(answer.additionalContext).toBeUndefined();
    });

    test(
        'trims without a summary and resumes the agent',
        OPTIONS,
        async ($, on) => {
            const host = fakeHost(on, 75_000);

            await $.session.start(SESSION);
            await $.tool.call({ tool: 'mcp__recontext__trim' });
            await $.session.state({ status: 'idle' });
            await host.clock.settle();

            expect(host.summarized).toEqual([]);
            expect(host.prompts).toEqual([
                'Your old tool results are cleared. Everything else is still in your context. Carry on with your next step.',
            ]);
        },
    );

    test(
        'compacts, restores what was saved and resumes',
        OPTIONS,
        async ($, on) => {
            const host = fakeHost(on, 90_000);

            await $.session.start(SESSION);
            await $.prompt.submit(TYPED);
            await $.tool.call({
                tool: 'mcp__recontext__compact',
                ...CHECKPOINT,
            });
            await $.session.state({ status: 'idle' });
            await host.clock.settle();

            expect(host.summarized).toEqual(['recontext']);
            expect(host.instructions.join('')).toContain('Keep every limit');
            expect(host.notes.join('')).toContain('Leave the API alone');
            expect(host.notes.join('')).toContain('do not rename anything');
            expect(host.prompts).toHaveLength(2);
        },
    );

    test(
        'runs a queued compaction once when idle comes twice',
        OPTIONS,
        async ($, on) => {
            const host = fakeHost(on, 90_000);

            await $.session.start(SESSION);
            await $.tool.call({
                tool: 'mcp__recontext__compact',
                ...CHECKPOINT,
            });
            await Promise.all([
                $.session.state({ status: 'idle' }),
                $.session.state({ status: 'idle' }),
            ]);
            await host.clock.settle();

            expect(host.summarized).toEqual(['recontext']);
            expect(host.prompts).toHaveLength(1);
        },
    );

    test('drops a queued compaction when the user speaks first', async ($, on) => {
        const host = fakeHost(on, 90_000);

        await $.session.start(SESSION);
        await $.tool.call({ tool: 'mcp__recontext__compact', ...CHECKPOINT });
        await $.prompt.submit(TYPED);
        await $.session.state({ status: 'idle' });
        await host.clock.settle();

        expect(host.summarized).toEqual([]);
        expect(host.prompts).toEqual([TYPED.text]);
    });

    test('drops a queued compaction when the turn is interrupted', async ($, on) => {
        const host = fakeHost(on, 90_000);

        await $.session.start(SESSION);
        await $.tool.call({ tool: 'mcp__recontext__compact', ...CHECKPOINT });
        await $.turn.complete(INTERRUPTED_TURN);
        await $.session.state({ status: 'idle' });
        await host.clock.settle();

        expect([host.summarized, host.prompts]).toEqual([[], []]);
    });

    test('saves what the user picks in a dialog and why they refuse', async ($, on) => {
        on('tool.call', { tool: 'AskUserQuestion' }, () => ({
            result: { answers: { 'Which store?': 'Redis' } },
        }));

        const host = fakeHost(on, 90_000);

        await $.session.start(SESSION);
        await $.tool.call({ tool: 'AskUserQuestion', questions: [] });
        await $.session.append(REFUSAL);
        await host.clock.settle();
        await $.session.compact({ trigger: 'auto', messages: transcript() });

        expect(host.notes.join('')).toContain('Answer: Redis');
        expect(host.notes.join('')).toContain('use pnpm');
    });

    test('leaves out the state of a checkpoint that work has passed', async ($, on) => {
        const host = fakeHost(on, 90_000);

        await $.session.start(SESSION);
        await $.tool.call({
            tool: 'mcp__recontext__checkpoint',
            ...CHECKPOINT,
        });
        await $.session.compact({
            trigger: 'auto',
            messages: historyOf('mcp__recontext__checkpoint', 'Bash'),
        });

        expect(host.notes.join('')).toContain('Leave the API alone');
        expect(host.notes.join('')).not.toContain('Cause found');
    });

    test('hints at a fresh start once the context is large', async ($, on) => {
        const hints: string[] = [];

        on('prompt.submit', { wait: false }, (_api, e, next) => {
            hints.push(...(e.context ?? []));

            return next(e);
        });
        fakeHost(on, 80_000);
        await $.session.start(SESSION);
        await $.prompt.submit(TYPED);
        await $.prompt.submit(TYPED);

        expect(hints).toHaveLength(1);
    });
});
