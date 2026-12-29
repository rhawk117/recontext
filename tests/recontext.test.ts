import { describe, expect, test } from 'claude-code/testing';
import type { EventOf } from 'claude-code';

import { fakeHost, SESSION, STEP, SUMMARY, TYPED } from './support/host';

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

describe('recontext', () => {
    test('reminds Claude once per stretch of growth, after a step', async ($, on) => {
        const host = fakeHost(on, { tokens: 90_000 });

        await $.session.start(SESSION);

        const first = await $.classic.PostToolBatch(STEP);

        host.context.tokens = 161_999;

        const second = await $.classic.PostToolBatch(STEP);

        host.context.tokens = 162_000;

        const third = await $.classic.PostToolBatch(STEP);

        expect(first.additionalContext).toEqual([
            expect.stringMatching(
                /^<context_reminder>\nYour context holds 90k/u,
            ),
        ]);
        expect(first.additionalContext?.[0]).toContain(
            'restart at about 31k tokens with your note',
        );
        expect(first.additionalContext?.[0]).toContain(
            'costs the user about $',
        );
        expect(second.additionalContext).toBeUndefined();
        expect(third.additionalContext?.[0]).toContain('holds 162k tokens');
    });

    test('reminds Claude with a prompt, but only once', async ($, on) => {
        const host = fakeHost(on, { tokens: 80_000 });

        await $.session.start(SESSION);
        await $.prompt.submit(TYPED);
        await $.prompt.submit(TYPED);

        expect(host.reminders).toEqual([
            expect.stringContaining('<context_reminder>'),
        ]);
    });

    test('counts the restart from the first answer of the session', async ($, on) => {
        const host = fakeHost(on, { tokens: 40_000 });

        await $.session.start(SESSION);
        await $.classic.PostToolBatch(STEP);
        host.context.tokens = 120_000;

        const answer = await $.classic.PostToolBatch(STEP);

        expect(answer.additionalContext?.[0]).toContain(
            'restart at about 41k tokens with your note',
        );
    });

    test('reminds Claude at a new request although a step just did', async ($, on) => {
        const host = fakeHost(on, { tokens: 90_000 });

        await $.session.start(SESSION);

        const first = await $.classic.PostToolBatch(STEP);

        await $.prompt.submit(TYPED);

        const next = await $.classic.PostToolBatch(STEP);

        expect(first.additionalContext?.[0]).toContain(
            'When this piece of work is finished',
        );
        expect(host.reminders).toEqual([
            expect.stringContaining('decide whether this request is separate'),
        ]);
        expect(next.additionalContext).toBeUndefined();
    });

    test('stays quiet while the context is small', async ($, on) => {
        fakeHost(on, { tokens: 60_000 });
        await $.session.start(SESSION);

        const answer = await $.classic.PostToolBatch(STEP);

        expect(answer.additionalContext).toBeUndefined();
    });

    test('counts growth from the first answer after a compaction', async ($, on) => {
        const host = fakeHost(on, { tokens: 60_000 });

        await $.session.start(SESSION);
        await $.session.compact({ trigger: 'auto', messages: [SUMMARY] });
        host.context.tokens = 55_000;
        await $.classic.PostToolBatch(STEP);
        host.context.tokens = 126_000;
        await $.prompt.submit(TYPED);

        expect(host.reminders).toEqual([]);
    });

    test('puts back what the user typed after a compaction', async ($, on) => {
        const host = fakeHost(on, { tokens: 60_000 });

        await $.session.start(SESSION);
        await $.prompt.submit(TYPED);
        await $.session.compact({ trigger: 'auto', messages: [SUMMARY] });

        expect(host.instructions.join('')).toContain('Keep every limit');
        expect(host.notes.join('')).toContain('do not rename anything');
        expect(host.notes.join('')).toContain('is out of date');
    });

    test('asks a headless run for nothing and puts the user back', async ($, on) => {
        const host = fakeHost(on, { tokens: 90_000 });

        await $.session.start({ ...SESSION, isInteractive: false });
        await $.prompt.submit({ ...TYPED, origin: { kind: 'sdk' } });

        const answer = await $.classic.PostToolBatch(STEP);

        await $.session.compact({ trigger: 'auto', messages: [SUMMARY] });

        expect([host.tools, host.reminders]).toEqual([[], []]);
        expect(answer.additionalContext).toBeUndefined();
        expect(host.notes.join('')).toContain('do not rename anything');
        expect(host.notes.join('')).not.toContain('context_reminder');
    });

    test('saves what the user picks in a dialog and why they refuse', async ($, on) => {
        on('tool.call', { tool: 'AskUserQuestion' }, () => ({
            result: { answers: { 'Which store?': 'Redis' } },
        }));

        const host = fakeHost(on, { tokens: 90_000 });

        await $.session.start(SESSION);
        await $.tool.call({ tool: 'AskUserQuestion', questions: [] });
        await $.session.append(REFUSAL);
        await host.clock.settle();
        await $.session.compact({ trigger: 'auto', messages: [SUMMARY] });

        expect(host.notes.join('')).toContain('Answer: Redis');
        expect(host.notes.join('')).toContain('use pnpm');
    });
});
