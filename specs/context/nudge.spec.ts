import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import {
    composeNudge,
    isNewWorkHintDue,
    NEW_WORK_HINT,
} from '../../src/core/context/nudge.ts';

const SITUATION = { canResume: true, isTrimWorthwhile: true };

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
        expect(composeNudge({ ...SITUATION, level: 'trim' })).toBe(
            `Your context holds many old tool results. When the current step is done, save a checkpoint with mcp__recontext__checkpoint, then call mcp__recontext__trim. It clears those results, keeps your recent ones, every error and all messages, and resumes you straight after. ${HABITS} ${DEPTH}`,
        );
    });

    test('suggests only a checkpoint when a trim would free too little', () => {
        expect(
            composeNudge({
                level: 'trim',
                canResume: true,
                isTrimWorthwhile: false,
            }),
        ).toBe(CHECKPOINT);
    });

    test('suggests compacting at the last level', () => {
        expect(composeNudge({ ...SITUATION, level: 'compact' })).toBe(COMPACT);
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

describe('composeNudge', { tags: ['core', 'property'] }, () => {
    test.prop([level()])(
        'offers only a checkpoint when nobody can resume the turn',
        (reached) => {
            const nudge = composeNudge({
                level: reached,
                ...SITUATION,
                canResume: false,
            });

            expect(nudge).toBe(CHECKPOINT);
        },
    );

    test.prop([level(), fc.boolean()])(
        'gives no figures, whatever the situation',
        (reached, canResume) => {
            const nudge = composeNudge({
                level: reached,
                ...SITUATION,
                canResume,
            });

            expect(nudge).not.toMatch(/\d/);
        },
    );
});
