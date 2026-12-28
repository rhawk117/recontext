import { test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import {
    composeNudge,
    findAdvice,
    isNewWorkHintDue,
    NEW_WORK_HINT,
} from '../../src/core/context/nudge.ts';

const HABITS =
    'From here on, read the part of a file you need, and give broad searches to the recontext:finder agent.';

const DEPTH =
    'There is room to finish this properly, so keep working at your normal depth.';

const COMPACT = `When the current step and its checks are done, call mcp__recontext__compact with a checkpoint. It compacts the conversation, puts your checkpoint back word for word and resumes you straight after. ${DEPTH}`;

const CHECKPOINT = `When the current step is done, save a checkpoint with mcp__recontext__checkpoint. Its constraints and facts are put back word for word if the conversation is compacted. ${HABITS} ${DEPTH}`;

describe('findAdvice', { tags: ['core', 'unit'] }, () => {
    test('offers a trim or a compaction only when the agent can be resumed', () => {
        expect([
            findAdvice('trim', true),
            findAdvice('compact', true),
            findAdvice('trim', false),
            findAdvice('compact', false),
            findAdvice('calm', true),
        ]).toEqual(['trim', 'compact', 'save', 'save', 'save']);
    });
});

describe('nudges', { tags: ['core', 'unit'] }, () => {
    test('says what to do for each kind of advice', () => {
        expect([
            composeNudge('trim'),
            composeNudge('compact'),
            composeNudge('save'),
        ]).toEqual([
            `Your context holds many old tool results. When the current step is done, save a checkpoint with mcp__recontext__checkpoint, then call mcp__recontext__trim. It clears those results, keeps your recent ones, every error and all messages, and resumes you straight after. ${HABITS} ${DEPTH}`,
            COMPACT,
            CHECKPOINT,
        ]);
    });

    test('leaves the choice to Claude when new work may start', () => {
        expect(NEW_WORK_HINT).toBe(
            'If this request starts separate work, first call mcp__recontext__compact with this request as the goal. If it builds on the work so far, carry on.',
        );
    });

    const hintCases = [
        {
            name: 'below the smallest size',
            tokens: 71_999,
            last: 0,
            due: false,
        },
        { name: 'at the smallest size', tokens: 72_000, last: 0, due: true },
        { name: 'soon after a hint', tokens: 91_999, last: 72_000, due: false },
        { name: 'a while after one', tokens: 92_000, last: 72_000, due: true },
        { name: 'after a compaction', tokens: 80_000, last: 90_000, due: true },
        { name: 'no growth', tokens: 90_000, last: 90_000, due: false },
        { name: 'just compacted', tokens: 20_000, last: 90_000, due: false },
    ];

    test.each(hintCases)(
        'hints at new work: $name',
        ({ tokens, last, due }) => {
            expect(isNewWorkHintDue(tokens, last)).toBe(due);
        },
    );
});
