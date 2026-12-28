import type { Message } from '../context/transcript';

export interface LoggedMessage {
    readonly sentAt: number;
    readonly text: string;
}

export interface MessageLog {
    readonly messages: readonly LoggedMessage[];
    readonly droppedCount: number;
}

export const EMPTY_LOG: MessageLog = { messages: [], droppedCount: 0 };

const MOST_CHARACTERS = 40_000;
const KEPT_AT_EACH_END = 2000;
const LONGEST_MESSAGE = KEPT_AT_EACH_END + KEPT_AT_EACH_END;

function shorten(text: string): string {
    if (text.length <= LONGEST_MESSAGE) {
        return text;
    }

    const start = text.slice(0, KEPT_AT_EACH_END);
    const end = text.slice(-KEPT_AT_EACH_END);
    const leftOut = text.length - LONGEST_MESSAGE;

    return `${start}\n[${leftOut} characters left out]\n${end}`;
}

function countCharacters(messages: readonly LoggedMessage[]): number {
    return messages.reduce((total, { text }) => total + text.length, 0);
}

function countOldest(
    messages: readonly LoggedMessage[],
    excess: number,
): number {
    let left = excess;

    return messages.filter(({ text }) => {
        const isOver = left > 0;

        left -= text.length;

        return isOver;
    }).length;
}

export function addMessage(
    log: MessageLog,
    { sentAt, text }: LoggedMessage,
): MessageLog {
    const messages = [...log.messages, { sentAt, text: shorten(text) }];
    const excess = countCharacters(messages) - MOST_CHARACTERS;
    const dropped = countOldest(messages, excess);

    return {
        messages: messages.slice(dropped),
        droppedCount: log.droppedCount + dropped,
    };
}

export function findLostMessages(
    log: MessageLog,
    transcript: readonly Message[],
): MessageLog {
    const lost = log.messages.filter(
        ({ text }) => !transcript.some((kept) => kept.text.includes(text)),
    );

    return { messages: lost, droppedCount: log.droppedCount };
}

function renderMessage({ sentAt, text }: LoggedMessage): string {
    const sent = new Date(sentAt).toISOString();

    return `<message sent="${sent}">\n${text}\n</message>`;
}

export function renderLog({ messages, droppedCount }: MessageLog): string {
    const lines = messages.map((message) => renderMessage(message));

    if (droppedCount > 0) {
        lines.unshift(`[${droppedCount} older messages left out]`);
    }

    return lines.join('\n');
}
