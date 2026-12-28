import { test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import { composeNudge, NEW_WORK_HINT } from '../../src/core/context/nudge.ts';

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

const COMPACT = `**Compact at the end of this step.** Otherwise it happens by itself soon, in the middle of whatever you are doing then.

${FINISH} Leave everything else for after.
2. Call mcp__recontext__compact with ${CONTENTS}
3. End your turn with one short line. You are resumed straight after, with your checkpoint and the user's own messages put back word for word.

${DEPTH}`;

describe('nudges', { tags: ['core', 'unit'] }, () => {
    test('orders one thing and lists the steps for each kind of advice', () => {
        expect([composeNudge('compact'), composeNudge('save')]).toEqual([
            COMPACT,
            SAVE,
        ]);
    });

    test('has Claude decide first whether a request is new work', () => {
        expect(NEW_WORK_HINT)
            .toBe(`**Before you start, decide whether this request is separate from the work so far.**

- **Separate** (another goal, and it needs little of what is in your context): call mcp__recontext__compact first, with this request as the goal. Then end your turn with one short line, and you are resumed to do it.
- **It builds on the work so far:** start on it now.`);
    });
});
