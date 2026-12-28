import { describe, expect, mock, test } from 'claude-code/testing';
import type { Plugin } from 'claude-code/testing';
import type { On, SessionMessage } from 'claude-code';

const LONG_RESULT = 'x'.repeat(80_000);

const CHECKPOINT = {
    goal: 'Fix the login test',
    constraints: ['Leave the API alone (user)'],
    state: 'Cause found',
    facts: ['Mocking the clock failed'],
    next: 'Patch auth.ts',
};

const FINISHED_TURN = {
    turnId: 'turn-1',
    reason: 'answer',
    answer: '',
    durationMs: 0,
    isAborted: false,
} as const;

const INTERRUPTED_TURN = {
    ...FINISHED_TURN,
    reason: 'aborted',
    isAborted: true,
} as const;

interface Host {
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

    mock.clock(on);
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

    return { prompts, notes, summarized, instructions };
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

describe('recontext', () => {
    test('nudges once per level, behind the tool result', async ($, on) => {
        fakeHost(on, 90_000);
        await $.session.start(SESSION);

        const first = await $.tool.call({ tool: 'Bash', command: 'ls' });
        const second = await $.tool.call({ tool: 'Bash', command: 'ls' });

        expect(first.context?.[0]).toContain('mcp__recontext__compact');
        expect(second.context).toBeUndefined();
    });

    test('stays quiet while there is room', async ($, on) => {
        fakeHost(on, 60_000);
        await $.session.start(SESSION);

        const answer = await $.tool.call({ tool: 'Bash', command: 'ls' });

        expect(answer).toEqual({ result: 'ok' });
    });

    test(
        'trims without a summary and resumes the agent',
        OPTIONS,
        async ($, on) => {
            const host = fakeHost(on, 75_000);

            await $.session.start(SESSION);
            await $.tool.call({
                tool: 'mcp__recontext__trim',
                next: 'Patch auth.ts',
            });
            await $.turn.complete(FINISHED_TURN);
            await $.session.state({ status: 'idle' });

            expect(host.summarized).toEqual([]);
            expect(host.prompts).toEqual([
                'Cleared 2 old tool results. Everything else is still in your context. Continue with your next step: Patch auth.ts',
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
            await $.turn.complete(FINISHED_TURN);
            await $.session.state({ status: 'idle' });

            expect(host.summarized).toEqual(['recontext']);
            expect(host.instructions.join('')).toContain('Keep every limit');
            expect(host.notes.join('')).toContain('Leave the API alone');
            expect(host.notes.join('')).toContain('do not rename anything');
            expect(host.prompts).toHaveLength(2);
        },
    );

    test('drops a queued compaction when the turn is interrupted', async ($, on) => {
        const host = fakeHost(on, 90_000);

        await $.session.start(SESSION);
        await $.tool.call({ tool: 'mcp__recontext__compact', ...CHECKPOINT });
        await $.turn.complete(INTERRUPTED_TURN);
        await $.session.state({ status: 'idle' });

        expect([host.summarized, host.prompts]).toEqual([[], []]);
    });

    test('drops a queued compaction when the user speaks first', async ($, on) => {
        const host = fakeHost(on, 90_000);

        await $.session.start(SESSION);
        await $.tool.call({ tool: 'mcp__recontext__compact', ...CHECKPOINT });
        await $.turn.complete(FINISHED_TURN);
        await $.turn.start({ text: 'wait', turnId: 'turn-2' });
        await $.session.state({ status: 'idle' });

        expect([host.summarized, host.prompts]).toEqual([[], []]);
    });

    test('saves what the user picks in a dialog and why they refuse', async ($, on) => {
        on('tool.call', { tool: 'AskUserQuestion' }, () => ({
            result: { answers: { 'Which store?': 'Redis' } },
        }));
        on('tool.call', { tool: 'Write' }, () => ({
            deny: 'To tell you how to proceed, the user said:\nuse pnpm',
        }));

        const host = fakeHost(on, 90_000);

        await $.session.start(SESSION);
        await $.tool.call({ tool: 'AskUserQuestion', questions: [] });
        await $.tool.call({ tool: 'Write', file_path: 'a', content: '' });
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
        await $.tool.call({ tool: 'Bash', command: 'ls' });
        await $.session.compact({ trigger: 'auto', messages: transcript() });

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
