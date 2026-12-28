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
    test('nudges once per level, after a step', async ($, on) => {
        fakeHost(on, { tokens: 90_000 });
        await $.session.start(SESSION);

        const first = await $.classic.PostToolBatch(STEP);
        const second = await $.classic.PostToolBatch(STEP);

        expect(first.additionalContext?.[0]).toContain(
            'mcp__recontext__compact',
        );
        expect(second.additionalContext).toBeUndefined();
    });

    test('asks a headless run for nothing and puts the user back', async ($, on) => {
        const host = fakeHost(on, { tokens: 90_000 });

        await $.session.start({ ...SESSION, isInteractive: false });
        await $.prompt.submit({ ...TYPED, origin: { kind: 'sdk' } });

        const answer = await $.classic.PostToolBatch(STEP);

        await $.session.compact({ trigger: 'auto', messages: [SUMMARY] });

        expect(host.tools).toEqual([]);
        expect(answer.additionalContext).toBeUndefined();
        expect(host.notes.join('')).toContain('do not rename anything');
        expect(host.notes.join('')).not.toContain('request from recontext');
    });

    test('stays quiet while there is room', async ($, on) => {
        fakeHost(on, { tokens: 60_000 });
        await $.session.start(SESSION);

        const answer = await $.classic.PostToolBatch(STEP);

        expect(answer.additionalContext).toBeUndefined();
    });

    test('follows a lowered compaction point', async ($, on) => {
        fakeHost(on, {
            tokens: 70_000,
            variables: { CLAUDE_AUTOCOMPACT_PCT_OVERRIDE: '70' },
        });
        await $.session.start(SESSION);

        const answer = await $.classic.PostToolBatch(STEP);

        expect(answer.additionalContext?.[0]).toContain('Compact at the end');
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

    test('asks about separate work once per stretch of growth', async ($, on) => {
        const host = fakeHost(on, { tokens: 80_000 });

        await $.session.start(SESSION);
        await $.prompt.submit(TYPED);
        host.context.tokens = 95_000;
        await $.prompt.submit(TYPED);

        expect(host.hints).toHaveLength(1);
        expect(host.hints[0]).toContain('separate from the work so far');
    });
});
