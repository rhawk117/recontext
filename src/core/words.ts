import type { Message } from './transcript';

export interface Words {
    readonly texts: readonly string[];
    readonly dropped: number;
}

export const NO_WORDS: Words = { texts: [], dropped: 0 };

const MOST_CHARACTERS = 40_000;
const LONGEST_END = 2000;
const LONGEST_MESSAGE = LONGEST_END + LONGEST_END;

function shorten(text: string): string {
    const extra = text.length - LONGEST_MESSAGE;

    if (extra <= 0) {
        return text;
    }

    const start = text.slice(0, LONGEST_END);
    const end = text.slice(-LONGEST_END);

    return `${start}\n[${extra} characters left out]\n${end}`;
}

function countCharacters(texts: readonly string[]): number {
    return texts.reduce((total, text) => total + text.length, 0);
}

export function addWords(words: Words, said: string): Words {
    const text = said.trim();

    if (text === '') {
        return words;
    }

    const texts = [...words.texts, shorten(text)];
    const dropped = texts.findIndex(
        (_, index) => countCharacters(texts.slice(index)) <= MOST_CHARACTERS,
    );

    return { texts: texts.slice(dropped), dropped: words.dropped + dropped };
}

export function findMissing(words: Words, messages: readonly Message[]): Words {
    const texts = words.texts.filter(
        (text) => !messages.some((message) => message.text.includes(text)),
    );

    return { texts, dropped: words.dropped };
}

export function renderWords({ texts, dropped }: Words): string {
    const title =
        'What the user said before the compaction, in their own words, oldest first. Where two conflict, follow the later one.';
    const gap = dropped === 0 ? [] : [`[${dropped} older messages left out]`];
    const messages = texts.map((text) => `<message>\n${text}\n</message>`);

    return texts.length === 0 ? '' : [title, ...gap, ...messages].join('\n');
}
