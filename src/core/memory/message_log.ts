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
const KEPT_AT_EACH_END = 10_000;
const KEPT_WHEN_FULL = 2000;
const GAP = '\n[The middle of this message is left out]\n';

function cutMiddle(text: string, kept: number): string {
    if (text.length <= kept + GAP.length + kept) {
        return text;
    }

    return `${text.slice(0, kept)}${GAP}${text.slice(-kept)}`;
}

export function countCharacters(messages: readonly LoggedMessage[]): number {
    return messages.reduce((total, { text }) => total + text.length, 0);
}

function cutOldest(
    messages: readonly LoggedMessage[],
    excess: number,
): readonly LoggedMessage[] {
    let left = excess;

    return messages.map(({ sentAt, text }) => {
        if (left <= 0) {
            return { sentAt, text };
        }

        const cut = cutMiddle(text, KEPT_WHEN_FULL);

        left -= text.length - cut.length;

        return { sentAt, text: cut };
    });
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
    const added = { sentAt, text: cutMiddle(text, KEPT_AT_EACH_END) };
    const all = [...log.messages, added];
    const messages = cutOldest(all, countCharacters(all) - MOST_CHARACTERS);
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
