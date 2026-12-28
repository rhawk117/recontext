import { test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import {
    composeNudge,
    findAdvice,
    isNewWorkHintDue,
    NEW_WORK_HINT,
} from '../../src/core/context/nudge.ts';

const FINISH =
    '1. Finish what is half done first: the remaining edits in this file, or the fix for a check that just failed. Run its check.';

const CONTENTS =
    'the goal, every limit the user gave, what is done and what proves it, what is left, and the next step.';

const HABITS =
    'From then on, read the part of a file you need, and give broad searches to the recontext:finder agent.';

const DEPTH =
    'There is room to finish this properly, so keep your normal depth and checks.';

const SAVE = `**Save a checkpoint at the end of this step.** If the conversation is compacted, only what you saved comes back word for word.

${FINISH}
2. Call mcp__recontext__checkpoint with ${CONTENTS}
3. Carry on with the next step.

${HABITS} ${DEPTH}`;

const TRIM = `**Clear your old tool results at the end of this step.** They fill most of your context, and you can get any of them back by running the call again.

${FINISH} Leave everything else for after.
2. Call mcp__recontext__checkpoint with ${CONTENTS}
3. Call mcp__recontext__trim. In \`keep\`, name each file or command whose result you still need word for word.
4. End your turn with one short line. You are resumed straight after, with your recent results, every error and all messages in place.

${HABITS} ${DEPTH}`;

const COMPACT = `**Compact at the end of this step.** Otherwise it happens by itself soon, in the middle of whatever you are doing then.

${FINISH} Leave everything else for after.
2. Call mcp__recontext__compact with ${CONTENTS}
3. End your turn with one short line. You are resumed straight after, with your checkpoint and the user's own messages put back word for word.

${DEPTH}`;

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
    test('orders one thing and lists the steps for each kind of advice', () => {
        expect([
            composeNudge('trim'),
            composeNudge('compact'),
            composeNudge('save'),
        ]).toEqual([TRIM, COMPACT, SAVE]);
    });

    test('has Claude decide first whether a request is new work', () => {
        expect(NEW_WORK_HINT)
            .toBe(`**Before you start, decide whether this request is separate from the work so far.**

- **Separate** (another goal, and it needs little of what is in your context): call mcp__recontext__compact first, with this request as the goal. Then end your turn with one short line, and you are resumed to do it.
- **It builds on the work so far:** start on it now.`);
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
