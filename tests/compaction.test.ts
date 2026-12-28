import { describe, expect, test } from 'claude-code/testing';
import type { SessionMessage } from 'claude-code';

import {
    CHECKPOINT,
    fakeHost,
    OWN_COMPACTION,
    SESSION,
    STEP,
    SUMMARY,
    TYPED,
} from './support/host';

const INTERRUPTED_TURN = {
    turnId: 'turn-1',
    reason: 'aborted',
    answer: '',
    durationMs: 0,
    isAborted: true,
} as const;

function historyOf(...tools: readonly string[]): SessionMessage[] {
    return tools.map((tool) => ({
        role: 'assistant',
        text: '',
        toolUses: [{ tool_use_id: tool, tool, input: { ...CHECKPOINT } }],
    }));
}

describe('compaction', () => {
    test('refuses to compact again right after a compaction', async ($, on) => {
        const host = fakeHost(on, { tokens: 90_000 });

        await $.session.start(SESSION);
        await $.session.compact({ trigger: 'auto', messages: [SUMMARY] });
        host.context.tokens = 40_000;

        const answer = await $.tool.call({
            tool: 'mcp__recontext__compact',
            ...CHECKPOINT,
        });

        await $.session.state({ status: 'idle' });
        await host.clock.settle();

        expect(answer.result).toContain('Nothing was compacted');
        expect(host.summarized).toEqual(['engine']);
        expect(host.notes.join('')).toContain('request from recontext');
    });

    test('resumes after a refusal that ended the turn', async ($, on) => {
        const host = fakeHost(on, { tokens: 90_000 });

        await $.session.start(SESSION);
        await $.session.compact({ trigger: 'auto', messages: [SUMMARY] });
        host.context.tokens = 33_000;
        await $.tool.call({ tool: 'mcp__recontext__compact', ...CHECKPOINT });
        await $.session.state({ status: 'idle' });
        await host.clock.settle();

        expect(host.prompts).toEqual([
            expect.stringContaining('nothing was compacted'),
        ]);
    });

    test('leaves Claude alone when it carried on after a refusal', async ($, on) => {
        const host = fakeHost(on, { tokens: 90_000 });

        await $.session.start(SESSION);
        await $.session.compact({ trigger: 'auto', messages: [SUMMARY] });
        host.context.tokens = 33_000;
        await $.tool.call({ tool: 'mcp__recontext__compact', ...CHECKPOINT });
        await $.classic.PostToolBatch(STEP);
        await $.session.state({ status: 'idle' });
        await host.clock.settle();

        expect(host.prompts).toEqual([]);
    });

    test(
        'compacts again once enough has come since',
        OWN_COMPACTION,
        async ($, on) => {
            const host = fakeHost(on, { tokens: 90_000 });

            await $.session.start(SESSION);
            await $.session.compact({ trigger: 'auto', messages: [SUMMARY] });
            host.context.tokens = 33_000;
            await $.classic.PostToolBatch(STEP);
            host.context.tokens = 53_000;

            const answer = await $.tool.call({
                tool: 'mcp__recontext__compact',
                ...CHECKPOINT,
            });

            await $.session.state({ status: 'idle' });
            await host.clock.settle();

            expect(answer.result).toContain('Queued');
            expect(host.summarized).toEqual(['engine', 'recontext']);
        },
    );

    test('counts new work from the first answer after a compaction', async ($, on) => {
        const host = fakeHost(on, { tokens: 60_000 });

        await $.session.start(SESSION);
        await $.session.compact({ trigger: 'auto', messages: [SUMMARY] });
        host.context.tokens = 55_000;
        await $.classic.PostToolBatch(STEP);
        host.context.tokens = 75_000;
        await $.prompt.submit(TYPED);

        expect(host.hints).toEqual([]);
    });

    test(
        'compacts once the turn has ended, puts back what was saved and resumes',
        OWN_COMPACTION,
        async ($, on) => {
            const host = fakeHost(on, { tokens: 90_000 });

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
            expect(host.notes.join('')).toContain('Cause found');
            expect(host.notes.join('')).toContain('do not rename anything');
            expect(host.prompts).toEqual([
                TYPED.text,
                expect.stringContaining('The conversation was compacted'),
            ]);
        },
    );

    test(
        'runs a queued compaction once when idle comes twice',
        OWN_COMPACTION,
        async ($, on) => {
            const host = fakeHost(on, { tokens: 90_000 });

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

    test('puts back what was saved and what the user typed', async ($, on) => {
        const host = fakeHost(on, { tokens: 90_000 });

        await $.session.start(SESSION);
        await $.prompt.submit(TYPED);
        await $.tool.call({
            tool: 'mcp__recontext__checkpoint',
            ...CHECKPOINT,
        });
        await $.session.compact({
            trigger: 'auto',
            messages: historyOf('mcp__recontext__checkpoint'),
        });

        expect(host.instructions.join('')).toContain('Keep every limit');
        expect(host.notes.join('')).toContain('Cause found');
        expect(host.notes.join('')).toContain('do not rename anything');
    });

    test('drops a queued compaction when the user speaks first', async ($, on) => {
        const host = fakeHost(on, { tokens: 90_000 });

        await $.session.start(SESSION);
        await $.tool.call({ tool: 'mcp__recontext__compact', ...CHECKPOINT });
        await $.prompt.submit(TYPED);
        await $.session.state({ status: 'idle' });
        await host.clock.settle();

        expect(host.summarized).toEqual([]);
        expect(host.prompts).toEqual([TYPED.text]);
    });

    test('drops a queued compaction when the turn is interrupted', async ($, on) => {
        const host = fakeHost(on, { tokens: 90_000 });

        await $.session.start(SESSION);
        await $.tool.call({ tool: 'mcp__recontext__compact', ...CHECKPOINT });
        await $.turn.complete(INTERRUPTED_TURN);
        await $.session.state({ status: 'idle' });
        await host.clock.settle();

        expect([host.summarized, host.prompts]).toEqual([[], []]);
    });

    test('leaves out the state of a checkpoint that work has passed', async ($, on) => {
        const host = fakeHost(on, { tokens: 90_000 });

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
});
