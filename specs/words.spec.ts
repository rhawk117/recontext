import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import type { Message } from '../src/core/transcript.ts';
import {
    addWords,
    findMissing,
    isFromUser,
    NO_WORDS,
    renderWords,
} from '../src/core/words.ts';
import type { Words } from '../src/core/words.ts';

const MOST_CHARACTERS = 40_000;
const LONGEST_MESSAGE = 4000;

const TABS = { at: Date.UTC(2026, 11, 24, 21, 15, 9), text: 'use tabs' };
const DOCS = {
    at: Date.UTC(2026, 11, 24, 21, 16),
    text: 'skip the docs',
};

function saveAll(said: readonly string[]): Words {
    let words = NO_WORDS;

    for (const text of said) {
        words = addWords(words, { at: 0, text });
    }

    return words;
}

function shortMessages(): fc.Arbitrary<readonly string[]> {
    const message = fc
        .string({ minLength: 1, maxLength: 200 })
        .filter((text) => text.trim() !== '');

    return fc.array(message, { maxLength: 40 });
}

function longMessages(): fc.Arbitrary<readonly string[]> {
    const message = fc
        .integer({ min: 2000, max: LONGEST_MESSAGE })
        .map((length) => 'x'.repeat(length));

    return fc.array(message, { minLength: 15, maxLength: 40 });
}

describe('addWords', { tags: ['core', 'property'] }, () => {
    test.prop([shortMessages()])(
        'keeps every message word for word and in order',
        (said) => {
            const texts = saveAll(said).said.map(({ text }) => text);

            expect(texts).toEqual(said.map((text) => text.trim()));
        },
    );

    test.prop([longMessages()])(
        'drops only the oldest, only when full, and counts them',
        (said) => {
            const { said: saved, dropped } = saveAll(said);
            const texts = saved.map(({ text }) => text);
            const kept = texts.join('').length;
            const lastDropped = said[dropped - 1]?.length ?? MOST_CHARACTERS;

            expect(texts).toEqual(said.slice(dropped));
            expect(texts.length + dropped).toBe(said.length);
            expect(kept).toBeLessThanOrEqual(MOST_CHARACTERS);
            expect(kept + lastDropped).toBeGreaterThanOrEqual(MOST_CHARACTERS);
        },
    );
});

describe('words', { tags: ['core', 'unit'] }, () => {
    test('saves nothing for an empty message', () => {
        expect(addWords(NO_WORDS, { at: 0, text: ' \n' })).toBe(NO_WORDS);
    });

    test('keeps a message of the longest length whole', () => {
        const said = 'x'.repeat(LONGEST_MESSAGE);

        expect(saveAll([said]).said).toEqual([{ at: 0, text: said }]);
    });

    test('drops nothing until the limit is passed', () => {
        const full = saveAll(
            Array.from({ length: 10 }, () => 'x'.repeat(4000)),
        );
        const over = addWords(full, { at: 1, text: 'y' });

        expect([full.dropped, full.said.length]).toEqual([0, 10]);
        expect([over.dropped, over.said.length]).toEqual([1, 10]);
        expect(over.said.at(-1)).toEqual({ at: 1, text: 'y' });
    });

    test('keeps both ends of a long paste and says what is missing', () => {
        const start = 'a'.repeat(2000);
        const end = 'z'.repeat(2000);

        expect(saveAll([`${start}middle${end}`]).said[0]?.text).toBe(
            `${start}\n[6 characters left out]\n${end}`,
        );
    });

    test('finds the messages that the compaction did not keep', () => {
        const words = { said: [TABS, DOCS], dropped: 2 };
        const messages: readonly Message[] = [
            { role: 'user', text: 'Summary', toolUses: [] },
            { role: 'user', text: 'They said: use tabs.', toolUses: [] },
        ];

        expect(findMissing(words, messages)).toEqual({
            said: [DOCS],
            dropped: 2,
        });
    });

    test('renders each message with when it was sent', () => {
        expect(renderWords({ said: [TABS, DOCS], dropped: 0 })).toBe(
            '<message sent="2026-12-24T21:15Z">\nuse tabs\n</message>\n<message sent="2026-12-24T21:16Z">\nskip the docs\n</message>',
        );
    });

    test('says how many older messages are missing', () => {
        expect(renderWords({ said: [], dropped: 3 })).toBe(
            '[3 older messages left out]',
        );
    });

    test('tells the user from agents, plugins and schedules', () => {
        const origins = ['composer', 'bridge', 'sdk', 'peer', 'plugin'];

        expect(origins.map((origin) => isFromUser(origin))).toEqual([
            true,
            true,
            true,
            false,
            false,
        ]);
    });
});
