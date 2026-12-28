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

export function addMessage(
    log: MessageLog,
    { sentAt, text }: LoggedMessage,
): MessageLog {
    const messages = [...log.messages, { sentAt, text: shorten(text) }];
    const firstKept = messages.findIndex(
        (_, index) => countCharacters(messages.slice(index)) <= MOST_CHARACTERS,
    );

    return {
        messages: messages.slice(firstKept),
        droppedCount: log.droppedCount + firstKept,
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
