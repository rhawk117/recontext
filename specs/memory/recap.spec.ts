import { test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import { EMPTY_LOG } from '../../src/core/memory/message_log.ts';
import {
    REMINDER_DONE,
    renderFreshStart,
    renderRecap,
} from '../../src/core/memory/recap.ts';

const GAP =
    'The conversation was just compacted, so earlier tool results are gone. What the summary kept from them still holds for everything you have not changed since. Read a file again before you edit it, or for a detail the summary lacks.';

const CLEARED =
    'You cleared your context, so the conversation and all tool results are gone. Files are as you left them. Read a file again before you edit it.';

const LOG = { messages: [{ sentAt: 0, text: 'Fix login' }], droppedCount: 0 };

const MESSAGE =
    '<message sent="1970-01-01T00:00:00.000Z">\nFix login\n</message>';

const NOTE = {
    note: 'Next: patch auth.ts:42',
    transcriptPath: '/home/dev/.claude/projects/shop/1.jsonl',
};

const SEARCH =
    'The conversation before is in /home/dev/.claude/projects/shop/1.jsonl, one JSON object per line. Search it for a detail your note lacks. Do not read it whole.';

describe('renderRecap', { tags: ['core', 'unit'] }, () => {
    test('says what is gone even when no message was lost', () => {
        expect(renderRecap({ ...EMPTY_LOG, droppedCount: 2 })).toBe(GAP);
    });

    test('puts back what the user said', () => {
        expect(renderRecap(LOG)).toBe(
            [
                GAP,
                'What you were told before the compaction, word for word, oldest first. Earlier requests may already be done:',
                MESSAGE,
            ].join('\n\n'),
        );
    });

    test('settles a reminder that outlived the compaction', () => {
        expect(REMINDER_DONE).toBe(
            'A context_reminder from before the compaction is out of date. Do not clear your context because of it.',
        );
    });
});

describe('renderFreshStart', { tags: ['core', 'unit'] }, () => {
    test("puts the note after the user's messages", () => {
        expect(renderFreshStart({ ...NOTE, log: LOG })).toBe(
            [
                CLEARED,
                'What you were told before you cleared it, word for word, oldest first. Earlier requests may already be done:',
                MESSAGE,
                'Your note:',
                'Next: patch auth.ts:42',
                SEARCH,
            ].join('\n\n'),
        );
    });

    test('holds the note alone when the user said nothing', () => {
        expect(renderFreshStart({ ...NOTE, log: EMPTY_LOG })).toBe(
            [CLEARED, 'Your note:', 'Next: patch auth.ts:42', SEARCH].join(
                '\n\n',
            ),
        );
    });
});
