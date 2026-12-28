import { test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import { renderSaved } from '../src/core/restore.ts';
import { NO_WORDS } from '../src/core/words.ts';

const GAP =
    'The conversation was just compacted. Tool results and files you no longer see are gone, so check one again before you rely on what the summary or a checkpoint says about it.';

const CHECKPOINT = {
    goal: 'Fix login',
    constraints: ['No new packages (user)'],
    state: 'Cause found',
    facts: ['Mocking failed'],
    next: 'Patch auth.ts',
};

const NOTES =
    'The user asked you to stick to this:\n- No new packages (user)\n\nFacts:\n- Mocking failed';

describe('renderSaved', { tags: ['core', 'unit'] }, () => {
    test('says what is gone even when nothing was saved', () => {
        const words = { ...NO_WORDS, dropped: 2 };

        expect(renderSaved({ checkpoint: null, words })).toBe(GAP);
    });

    test('puts earlier messages before a whole, current checkpoint', () => {
        const said = [{ at: 0, text: 'Fix login' }];
        const words = { said, dropped: 0 };
        const checkpoint = { checkpoint: CHECKPOINT, isCurrent: true };

        expect(renderSaved({ checkpoint, words })).toBe(
            [
                GAP,
                'What you were told before the compaction, word for word, oldest first. Earlier requests may already be done:',
                '<message sent="1970-01-01T00:00Z">\nFix login\n</message>',
                'Your checkpoint from just before the compaction:',
                'Goal: Fix login',
                'The user asked you to stick to this:\n- No new packages (user)',
                'State: Cause found',
                'Facts:\n- Mocking failed',
                'Next: Patch auth.ts',
            ].join('\n\n'),
        );
    });

    test('keeps only the lasting parts of an outdated checkpoint', () => {
        const checkpoint = { checkpoint: CHECKPOINT, isCurrent: false };

        expect(renderSaved({ checkpoint, words: NO_WORDS })).toBe(
            [
                GAP,
                'Notes from your last checkpoint. You worked on after saving it, so its goal, state and next step are left out:',
                NOTES,
            ].join('\n\n'),
        );
    });

    test('says nothing about an outdated checkpoint without notes', () => {
        const bare = { ...CHECKPOINT, constraints: [], facts: [] };
        const checkpoint = { checkpoint: bare, isCurrent: false };

        expect(renderSaved({ checkpoint, words: NO_WORDS })).toBe(GAP);
    });
});
