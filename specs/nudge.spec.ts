import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import { composeNudge, isHintDue, NEW_WORK } from '../src/core/nudge.ts';
import { usesOf } from './support/arbitraries.ts';

const SITUATION = {
    fill: { tokens: 260_000, limit: 367_000 },
    trim: { messages: [], cleared: usesOf(42), tokens: 120_000 },
    canResume: true,
};

const LITTLE_TO_CLEAR = {
    ...SITUATION,
    trim: { messages: [], cleared: usesOf(1), tokens: 1000 },
};

const HABITS =
    'From here on, read the part of a file you need, and give broad searches to the recontext:finder agent.';

const DEPTH =
    'There is room to finish this properly, so keep working at your normal depth.';

const COMPACT = `When the current step and its checks are done, call mcp__recontext__compact with a checkpoint. It compacts the conversation, puts your checkpoint back word for word and resumes you straight after. ${DEPTH}`;

const CHECKPOINT = `When the current step is done, save a checkpoint with mcp__recontext__checkpoint. Its constraints and facts are put back word for word if the conversation is compacted. ${HABITS} ${DEPTH}`;

function level(): fc.Arbitrary<'trim' | 'compact'> {
    return fc.constantFrom('trim', 'compact');
}

describe('composeNudge', { tags: ['core', 'unit'] }, () => {
    test('suggests a checkpoint and a trim when it frees enough', () => {
        expect(composeNudge('trim', SITUATION)).toBe(
            `Your context holds many old tool results. When the current step is done, save a checkpoint with mcp__recontext__checkpoint, then call mcp__recontext__trim. It clears those results, keeps your recent ones, every error and all messages, and resumes you straight after. ${HABITS} ${DEPTH}`,
        );
    });

    test('suggests only a checkpoint when a trim would free too little', () => {
        expect(composeNudge('trim', LITTLE_TO_CLEAR)).toBe(CHECKPOINT);
    });

    test('suggests compacting at the last level', () => {
        expect(composeNudge('compact', SITUATION)).toBe(COMPACT);
    });

    test('leaves the choice to Claude when new work may start', () => {
        expect(NEW_WORK).toBe(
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
            expect(isHintDue(tokens, last)).toBe(due);
        },
    );
});

describe('composeNudge', { tags: ['core', 'property'] }, () => {
    test.prop([level()])(
        'offers only a checkpoint when nobody can resume the turn',
        (reached) => {
            const nudge = composeNudge(reached, {
                ...SITUATION,
                canResume: false,
            });

            expect(nudge).toBe(CHECKPOINT);
        },
    );

    test.prop([level(), fc.boolean()])(
        'gives no figures, whatever the situation',
        (reached, canResume) => {
            const nudge = composeNudge(reached, { ...SITUATION, canResume });

            expect(nudge).not.toMatch(/\d/);
        },
    );
});
