import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import type { Message } from '../../src/core/context/transcript.ts';
import {
    addMessage,
    EMPTY_LOG,
    findLostMessages,
    renderLog,
} from '../../src/core/memory/message_log.ts';
import type { MessageLog } from '../../src/core/memory/message_log.ts';

const MOST_CHARACTERS = 40_000;
const GAP = '\n[The middle of this message is left out]\n';
const LONGEST_MESSAGE = 20_000 + GAP.length;
const LONGEST_WHEN_FULL = 4000 + GAP.length;

const TABS = { sentAt: Date.UTC(2026, 11, 24, 21, 15, 9), text: 'use tabs' };
const DOCS = {
    sentAt: Date.UTC(2026, 11, 24, 21, 16),
    text: 'skip the docs',
};

function saveAll(said: readonly string[]): MessageLog {
    let log = EMPTY_LOG;

    for (const text of said) {
        log = addMessage(log, { sentAt: 0, text });
    }

    return log;
}

function shortMessages(): fc.Arbitrary<readonly string[]> {
    const message = fc.string({ minLength: 1, maxLength: 200 });

    return fc.array(message, { maxLength: 40 });
}

function longMessages(): fc.Arbitrary<readonly string[]> {
    const message = fc
        .integer({ min: 2000, max: LONGEST_WHEN_FULL })
        .map((length) => 'x'.repeat(length));

    return fc.array(message, { minLength: 15, maxLength: 40 });
}

function pastes(): fc.Arbitrary<readonly string[]> {
    const message = fc
        .integer({ min: 1, max: LONGEST_MESSAGE + LONGEST_MESSAGE })
        .map((length) => 'x'.repeat(length));

    return fc.array(message, { minLength: 1, maxLength: 12 });
}

describe('addMessage', { tags: ['core', 'property'] }, () => {
    test.prop([shortMessages()])(
        'keeps every message word for word and in order',
        (said) => {
            const texts = saveAll(said).messages.map(({ text }) => text);

            expect(texts).toEqual(said);
        },
    );

    test.prop([longMessages()])(
        'drops only the oldest, only when full, and counts them',
        (said) => {
            const { messages, droppedCount } = saveAll(said);
            const texts = messages.map(({ text }) => text);
            const kept = texts.join('').length;
            const lastDropped =
                said[droppedCount - 1]?.length ?? MOST_CHARACTERS;

            expect(texts).toEqual(said.slice(droppedCount));
            expect(texts.length + droppedCount).toBe(said.length);
            expect(kept).toBeLessThanOrEqual(MOST_CHARACTERS);
            expect(kept + lastDropped).toBeGreaterThanOrEqual(MOST_CHARACTERS);
        },
    );

    test.prop([pastes()])(
        'cuts long messages before it drops any, and stays within the limit',
        (said) => {
            const { messages, droppedCount } = saveAll(said);
            const lengths = messages.map(({ text }) => text.length);
            const total = lengths.reduce((sum, length) => sum + length, 0);
            const isDropping = droppedCount > 0;
            const uncut = lengths.filter(
                (length) => length > LONGEST_WHEN_FULL,
            );

            expect(total).toBeLessThanOrEqual(MOST_CHARACTERS);
            expect(isDropping && uncut.length > 0).toBe(false);
        },
    );
});

describe('message log', { tags: ['core', 'unit'] }, () => {
    test('keeps a message of the longest length whole', () => {
        const said = 'x'.repeat(LONGEST_MESSAGE);

        expect(saveAll([said]).messages).toEqual([{ sentAt: 0, text: said }]);
    });

    test('drops nothing until the limit is passed', () => {
        const full = saveAll(
            Array.from({ length: 10 }, () => 'x'.repeat(4000)),
        );
        const over = addMessage(full, { sentAt: 1, text: 'y' });

        expect([full.droppedCount, full.messages.length]).toEqual([0, 10]);
        expect([over.droppedCount, over.messages.length]).toEqual([1, 10]);
        expect(over.messages.at(-1)).toEqual({ sentAt: 1, text: 'y' });
    });

    test('keeps both ends of a very long paste and says so', () => {
        const start = 'a'.repeat(10_000);
        const end = 'z'.repeat(10_000);
        const middle = 'm'.repeat(GAP.length + 1);

        expect(saveAll([`${start}${middle}${end}`]).messages[0]?.text).toBe(
            `${start}${GAP}${end}`,
        );
    });

    test('leaves pastes whole that just fit together', () => {
        const pasted = ['x'.repeat(20_000), 'y'.repeat(20_000)];
        const texts = saveAll(pasted).messages.map(({ text }) => text);

        expect(texts).toEqual(pasted);
    });

    test('cuts the oldest paste first when room runs out', () => {
        const first = `${'a'.repeat(9000)}${'b'.repeat(9000)}`;
        const second = 'c'.repeat(18_000);
        const third = 'd'.repeat(5000);
        const texts = saveAll([first, second, third]).messages.map(
            ({ text }) => text,
        );

        expect(texts).toEqual([
            `${'a'.repeat(2000)}${GAP}${'b'.repeat(2000)}`,
            second,
            third,
        ]);
    });

    test('finds the messages that the compaction did not keep', () => {
        const log = { messages: [TABS, DOCS], droppedCount: 2 };
        const transcript: readonly Message[] = [
            { role: 'user', text: 'Summary', toolUses: [] },
            { role: 'user', text: 'They said: use tabs.', toolUses: [] },
        ];

        expect(findLostMessages(log, transcript)).toEqual({
            messages: [DOCS],
            droppedCount: 2,
        });
    });

    test('renders each message with when it was sent', () => {
        expect(renderLog({ messages: [TABS, DOCS], droppedCount: 0 })).toBe(
            '<message sent="2026-12-24T21:15:09.000Z">\nuse tabs\n</message>\n<message sent="2026-12-24T21:16:00.000Z">\nskip the docs\n</message>',
        );
    });

    test('says how many older messages are missing', () => {
        expect(renderLog({ messages: [], droppedCount: 3 })).toBe(
            '[3 older messages left out]',
        );
    });
});
