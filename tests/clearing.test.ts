import { describe, expect, test } from 'claude-code/testing';

import {
    CLEAR,
    fakeHost,
    REFUSAL,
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

describe('clearing', () => {
    test("starts over with the note and the user's words", async ($, on) => {
        const host = fakeHost(on, { tokens: 90_000 });

        await $.session.start(SESSION);
        await $.prompt.submit(TYPED);

        const answer = await $.tool.call(CLEAR);

        await $.session.state({ status: 'idle' });
        await host.clock.settle();

        expect(answer.result).toContain('Queued');
        expect(host.loaded).toEqual([
            expect.stringContaining('do not rename anything'),
        ]);
        expect(host.loaded[0]).toContain('Next: patch auth.ts');
        expect(host.loaded[0]).toContain('/old.jsonl');
    });

    test('clears once when idle comes twice', async ($, on) => {
        const host = fakeHost(on, { tokens: 90_000 });

        await $.session.start(SESSION);
        await $.tool.call(CLEAR);
        await Promise.all([
            $.session.state({ status: 'idle' }),
            $.session.state({ status: 'idle' }),
        ]);
        await host.clock.settle();

        expect(host.loaded).toHaveLength(1);
        expect(host.prompts).toHaveLength(1);
    });

    test('refuses to clear when the context was just freed', async ($, on) => {
        const host = fakeHost(on, { tokens: 90_000 });

        await $.session.start(SESSION);
        await $.session.compact({ trigger: 'auto', messages: [SUMMARY] });
        host.context.tokens = 33_000;

        const answer = await $.tool.call(CLEAR);

        await $.session.state({ status: 'idle' });
        await host.clock.settle();

        expect(answer.result).toContain('Nothing was cleared');
        expect(host.loaded).toEqual([]);
        expect(host.prompts).toEqual([
            expect.stringContaining('nothing was cleared'),
        ]);
    });

    test('clears again once enough has come since', async ($, on) => {
        const host = fakeHost(on, { tokens: 90_000 });

        await $.session.start(SESSION);
        await $.session.compact({ trigger: 'auto', messages: [SUMMARY] });
        host.context.tokens = 33_000;
        await $.classic.PostToolBatch(STEP);
        host.context.tokens = 53_000;
        await $.tool.call(CLEAR);
        await $.session.state({ status: 'idle' });
        await host.clock.settle();

        expect(host.loaded).toHaveLength(1);
    });

    test('leaves Claude alone when it carried on after a refusal', async ($, on) => {
        const host = fakeHost(on, { tokens: 90_000 });

        await $.session.start(SESSION);
        await $.session.compact({ trigger: 'auto', messages: [SUMMARY] });
        host.context.tokens = 33_000;
        await $.tool.call(CLEAR);
        await $.classic.PostToolBatch(STEP);
        await $.classic.PostToolBatch(STEP);
        await $.session.state({ status: 'idle' });
        await host.clock.settle();

        expect([host.loaded, host.prompts]).toEqual([[], []]);
    });

    test('takes the step that called clear as its own, also from a script', async ($, on) => {
        const host = fakeHost(on, { tokens: 90_000 });

        await $.session.start(SESSION);
        await $.session.compact({ trigger: 'auto', messages: [SUMMARY] });
        host.context.tokens = 33_000;
        await $.tool.call(CLEAR);
        host.context.tokens = 120_000;

        const step = await $.classic.PostToolBatch(STEP);

        await $.session.state({ status: 'idle' });
        await host.clock.settle();

        expect(step.additionalContext).toBeUndefined();
        expect(host.prompts).toEqual([
            expect.stringContaining('nothing was cleared'),
        ]);
    });

    test('drops a queued clear when the user speaks first', async ($, on) => {
        const host = fakeHost(on, { tokens: 90_000 });

        await $.session.start(SESSION);
        await $.tool.call(CLEAR);
        await $.prompt.submit(TYPED);
        await $.session.state({ status: 'idle' });
        await host.clock.settle();

        expect(host.loaded).toEqual([]);
        expect(host.prompts).toEqual([TYPED.text]);
    });

    test('drops a queued clear when the turn is interrupted', async ($, on) => {
        const host = fakeHost(on, { tokens: 90_000 });

        await $.session.start(SESSION);
        await $.tool.call(CLEAR);
        await $.turn.complete(INTERRUPTED_TURN);
        await $.session.state({ status: 'idle' });
        await host.clock.settle();

        expect([host.loaded, host.prompts]).toEqual([[], []]);
    });

    test('says why when something else kept the context', async ($, on) => {
        const host = fakeHost(on, { tokens: 90_000 });

        await $.session.start(SESSION);
        await $.tool.call(CLEAR);
        await $.session.state({ status: 'idle' });
        await host.clock.settle();

        expect(host.prompts).toEqual([
            expect.stringContaining(`left as it was: ${REFUSAL}`),
        ]);
    });

    test('takes no empty note and no call from a subagent', async ($, on) => {
        fakeHost(on, { tokens: 90_000 });
        await $.session.start(SESSION);

        const empty = await $.tool.call({ ...CLEAR, note: ' ' });
        const nested = await $.tool.call({ ...CLEAR, agentId: 'agent-1' });

        expect(empty.result).toContain('the note must hold some text');
        expect(nested.result).toContain('main conversation only');
    });
});
