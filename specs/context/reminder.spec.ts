import { test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import { composeReminder } from '../../src/core/context/reminder.ts';
import type { Situation } from '../../src/core/context/reminder.ts';

const MILLION = 1_000_000;

const LARGE: Situation = {
    occasion: 'step',
    tokens: 267_000,
    startTokens: 45_000,
    messageCharacters: 20_000,
    price: { fresh: 4 / MILLION, read: 0.2 / MILLION },
    ttl: '1h',
};

const SMALL: Situation = {
    ...LARGE,
    occasion: 'request',
    tokens: 72_000,
    startTokens: 30_000,
    messageCharacters: 0,
};

const PRICED = `<context_reminder>
Your context holds 267k tokens, and every request reads all of it again, for about $0.05 each time. There is room to go on, so nothing has to be cut short.

- **Clear it yourself:** call mcp__recontext__clear with a note you write. You restart at about 51k tokens with your note and the user's own messages. It costs the user about $0.39.
- **Leave it:** Claude Code compacts the conversation when the context is full. You restart at about 80k tokens with a summary you do not control. It costs the user about $0.72.

**When this piece of work is finished and checked, and the next one needs little of what is in your context, clear before you start it.** In the middle of a piece of work, or when little is left to do, carry on.
</context_reminder>`;

const UNPRICED = `<context_reminder>
Your context holds 72k tokens, and every request reads all of it again. There is room to go on, so nothing has to be cut short.

- **Clear it yourself:** call mcp__recontext__clear with a note you write. You restart at about 31k tokens with your note and the user's own messages.
- **Leave it:** Claude Code compacts the conversation when the context is full. You restart at about 44k tokens with a summary you do not control.

**Before you start, decide whether this request is separate from the work so far.**

- **Separate** (another goal, and it needs little of what is in your context): clear first, then end your turn with one short line. You are resumed to do it.
- **It builds on the work so far:** start on it now.
</context_reminder>`;

describe('composeReminder', { tags: ['core', 'unit'] }, () => {
    test('sets both ways side by side, with tokens and dollars', () => {
        expect(composeReminder(LARGE)).toBe(PRICED);
    });

    test('leaves dollars out for a model without a known price', () => {
        expect(composeReminder({ ...SMALL, price: null })).toBe(UNPRICED);
    });

    test('names the price from one cent on', () => {
        expect(composeReminder({ ...LARGE, tokens: 50_000 })).toContain(
            'for about $0.01 each time',
        );
    });

    test('does not round a small price down to nothing', () => {
        const cheap = { fresh: 0.1 / MILLION, read: 0.01 / MILLION };

        expect(composeReminder({ ...SMALL, price: cheap })).toContain(
            'for less than $0.01 each time',
        );
    });
});
