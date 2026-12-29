import { atom, read, update } from 'claude-code';
import type { Atom, EngineInterface } from 'claude-code';

import type { Message } from '../core/context/transcript';
import {
    addMessage,
    EMPTY_LOG,
    findLostMessages,
} from '../core/memory/message_log';
import type { MessageLog } from '../core/memory/message_log';
import {
    REMINDER_DONE,
    renderFreshStart,
    renderRecap,
} from '../core/memory/recap';
import { joinSections } from '../core/sections';
import { hasReminders, noteFreedContext } from './context';

const userMessages: Atom<MessageLog> = atom(
    { plugin: 'recontext', key: 'userMessages' },
    EMPTY_LOG,
);

const agentTasks = new Map<string, MessageLog>();

export function readMessages($: EngineInterface): Promise<MessageLog> {
    return read($, userMessages);
}

export async function logUserMessage(
    $: EngineInterface,
    text: string,
): Promise<void> {
    const sentAt = await $.clock.now();

    await update(
        $,
        userMessages,
        (current) => addMessage(current, { sentAt, text }),
        { lasts: 'transcript' },
    );
}

export async function logAgentTask(
    $: EngineInterface,
    agentId: string,
    text: string,
): Promise<void> {
    const sentAt = await $.clock.now();
    const log = agentTasks.get(agentId) ?? EMPTY_LOG;

    agentTasks.set(agentId, addMessage(log, { sentAt, text }));
}

export async function restoreMain(
    $: EngineInterface,
    kept: readonly Message[],
): Promise<void> {
    const log = await readMessages($);
    const recap = renderRecap(findLostMessages(log, kept));
    const text = joinSections([recap, hasReminders() ? REMINDER_DONE : null]);

    await $.session.append({
        message: { type: 'user', content: [{ type: 'text', text }] },
    });
}

export async function restoreAgent(
    $: EngineInterface,
    agentId: string,
    kept: readonly Message[],
): Promise<void> {
    const log = agentTasks.get(agentId) ?? EMPTY_LOG;
    const text = renderRecap(findLostMessages(log, kept));

    await $.session.append({
        message: { type: 'user', content: [{ type: 'text', text }] },
        agentId,
    });
}

export async function startOver(
    $: EngineInterface,
    note: string,
): Promise<string | null> {
    const [log, { transcriptPath }] = await Promise.all([
        readMessages($),
        $.session.info(),
    ]);
    const text = renderFreshStart({ note, log, transcriptPath });
    const { skip } = await $.session.load({
        messages: [{ role: 'user', text, toolUses: [] }],
    });

    if (skip != null) {
        return skip;
    }

    await Promise.all([
        update($, userMessages, () => log, { lasts: 'transcript' }),
        noteFreedContext($),
    ]);

    return null;
}
