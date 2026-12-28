import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import type { Message } from '../src/core/transcript.ts';
import {
    addWords,
    findMissing,
    NO_WORDS,
    renderWords,
} from '../src/core/words.ts';
import type { Words } from '../src/core/words.ts';

const MOST_CHARACTERS = 40_000;
const LONGEST_MESSAGE = 4000;

function saveAll(said: readonly string[]): Words {
    let words = NO_WORDS;

    for (const text of said) {
        words = addWords(words, text);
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
            expect(saveAll(said)).toEqual({
                texts: said.map((text) => text.trim()),
                dropped: 0,
            });
        },
    );

    test.prop([longMessages()])(
        'drops only the oldest, only when full, and counts them',
        (said) => {
            const { texts, dropped } = saveAll(said);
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
        expect(addWords(NO_WORDS, ' \n')).toBe(NO_WORDS);
    });

    test('keeps a message of the longest length whole', () => {
        const said = 'x'.repeat(LONGEST_MESSAGE);

        expect(addWords(NO_WORDS, said).texts).toEqual([said]);
    });

    test('drops nothing until the limit is passed', () => {
        const full = saveAll(
            Array.from({ length: 10 }, () => 'x'.repeat(4000)),
        );
        const over = addWords(full, 'y');

        expect([full.dropped, full.texts.length]).toEqual([0, 10]);
        expect([over.dropped, over.texts.length]).toEqual([1, 10]);
        expect(over.texts.at(-1)).toBe('y');
    });

    test('keeps both ends of a long paste and says what is missing', () => {
        const start = 'a'.repeat(2000);
        const end = 'z'.repeat(2000);

        expect(addWords(NO_WORDS, `${start}middle${end}`).texts).toEqual([
            `${start}\n[6 characters left out]\n${end}`,
        ]);
    });

    test('finds the messages that the compaction did not keep', () => {
        const words = { texts: ['use tabs', 'skip the docs'], dropped: 2 };
        const messages: readonly Message[] = [
            { role: 'user', text: 'Summary', toolUses: [] },
            { role: 'user', text: 'They said: use tabs.', toolUses: [] },
        ];

        expect(findMissing(words, messages)).toEqual({
            texts: ['skip the docs'],
            dropped: 2,
        });
    });

    const TITLE =
        'What the user said before the compaction, in their own words, oldest first. Where two conflict, follow the later one.';

    const renderCases = [
        { name: 'nothing', words: { texts: [], dropped: 3 }, text: '' },
        {
            name: 'every message',
            words: { texts: ['use tabs', 'go'], dropped: 0 },
            text: `${TITLE}\n<message>\nuse tabs\n</message>\n<message>\ngo\n</message>`,
        },
        {
            name: 'a gap before the first',
            words: { texts: ['go'], dropped: 3 },
            text: `${TITLE}\n[3 older messages left out]\n<message>\ngo\n</message>`,
        },
    ];

    test.each(renderCases)('renders $name', ({ words, text }) => {
        expect(renderWords(words)).toBe(text);
    });
});
