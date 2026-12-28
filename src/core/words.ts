import type { Message } from './transcript';

export interface Said {
    readonly at: number;
    readonly text: string;
}

export interface Words {
    readonly said: readonly Said[];
    readonly dropped: number;
}

export const NO_WORDS: Words = { said: [], dropped: 0 };

const MOST_CHARACTERS = 40_000;
const LONGEST_END = 2000;
const LONGEST_MESSAGE = LONGEST_END + LONGEST_END;
const MINUTES_LENGTH = 'YYYY-MM-DDTHH:MM'.length;

const USER_ORIGINS: ReadonlySet<string> = new Set([
    'composer',
    'bridge',
    'sdk',
]);

export function isFromUser(origin: string): boolean {
    return USER_ORIGINS.has(origin);
}

function shorten(text: string): string {
    const extra = text.length - LONGEST_MESSAGE;

    if (extra <= 0) {
        return text;
    }

    const start = text.slice(0, LONGEST_END);
    const end = text.slice(-LONGEST_END);

    return `${start}\n[${extra} characters left out]\n${end}`;
}

function countCharacters(said: readonly Said[]): number {
    return said.reduce((total, { text }) => total + text.length, 0);
}

export function addWords(words: Words, { at, text }: Said): Words {
    const trimmed = text.trim();

    if (trimmed === '') {
        return words;
    }

    const said = [...words.said, { at, text: shorten(trimmed) }];
    const dropped = said.findIndex(
        (_, index) => countCharacters(said.slice(index)) <= MOST_CHARACTERS,
    );

    return { said: said.slice(dropped), dropped: words.dropped + dropped };
}

export function findMissing(words: Words, messages: readonly Message[]): Words {
    const said = words.said.filter(
        ({ text }) => !messages.some((message) => message.text.includes(text)),
    );

    return { said, dropped: words.dropped };
}

function renderSaid({ at, text }: Said): string {
    const sent = new Date(at).toISOString().slice(0, MINUTES_LENGTH);

    return `<message sent="${sent}Z">\n${text}\n</message>`;
}

export function renderWords({ said, dropped }: Words): string {
    const gap = dropped === 0 ? [] : [`[${dropped} older messages left out]`];

    return [...gap, ...said.map((one) => renderSaid(one))].join('\n');
}
