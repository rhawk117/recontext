import { test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import { renderSaved } from '../src/core/restore.ts';
import { NO_WORDS } from '../src/core/words.ts';

const GAP =
    'The conversation was just compacted. Tool results and files you no longer see are gone, so check one again before you rely on what the summary or a checkpoint says about it.';

const CHECKPOINT = {
    goal: 'Fix login',
    constraints: [],
    state: 'Cause found',
    facts: [],
    next: 'Patch auth.ts',
};

describe('renderSaved', { tags: ['core', 'unit'] }, () => {
    test('says what is gone even when nothing was saved', () => {
        expect(renderSaved({ checkpoint: null, words: NO_WORDS })).toBe(GAP);
    });

    test("puts the user's words before the agent's checkpoint", () => {
        const words = { texts: ['Fix login'], dropped: 0 };

        expect(renderSaved({ checkpoint: CHECKPOINT, words })).toBe(
            [
                GAP,
                'What the user said before the compaction, in their own words, oldest first. Where two conflict, follow the later one.\n<message>\nFix login\n</message>',
                'Your checkpoint from before the compaction:',
                'Goal: Fix login',
                'State: Cause found',
                'Next: Patch auth.ts',
            ].join('\n\n'),
        );
    });
});
