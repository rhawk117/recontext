import { atom, read, update } from 'claude-code';
import type { Atom, EngineInterface } from 'claude-code';

import type { Message } from '../core/context/transcript';
import { hasWorkSinceSave, outdate } from '../core/memory/checkpoint';
import type { Checkpoint, SavedCheckpoint } from '../core/memory/checkpoint';
import {
    addMessage,
    EMPTY_LOG,
    findLostMessages,
} from '../core/memory/message_log';
import type { MessageLog } from '../core/memory/message_log';
import { renderRecap, REQUESTS_DONE } from '../core/memory/recap';
import { joinSections } from '../core/sections';
import { asksForSaves } from './context';

export interface Compaction {
    readonly before: readonly Message[];
    readonly kept: readonly Message[];
}

const savedCheckpoint: Atom<SavedCheckpoint | null> = atom(
    { plugin: 'recontext', key: 'savedCheckpoint' },
    null,
);

const userMessages: Atom<MessageLog> = atom(
    { plugin: 'recontext', key: 'userMessages' },
    EMPTY_LOG,
);

const agentTasks = new Map<string, MessageLog>();

export async function saveCheckpoint(
    $: EngineInterface,
    checkpoint: Checkpoint,
): Promise<void> {
    await update($, savedCheckpoint, () => ({ checkpoint, isCurrent: true }), {
        lasts: 'transcript',
    });
}

async function settleCheckpoint(
    $: EngineInterface,
    before: readonly Message[],
): Promise<SavedCheckpoint | null> {
    const saved = await read($, savedCheckpoint);

    if (saved?.isCurrent !== true || !hasWorkSinceSave(before)) {
        return saved;
    }

    return update($, savedCheckpoint, (current) => outdate(current), {
        lasts: 'transcript',
    });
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
    { before, kept }: Compaction,
): Promise<void> {
    const [log, checkpoint] = await Promise.all([
        read($, userMessages),
        settleCheckpoint($, before),
    ]);
    const recap = renderRecap({
        checkpoint,
        lost: findLostMessages(log, kept),
    });
    const settled = asksForSaves() ? REQUESTS_DONE : null;
    const text = joinSections([recap, settled]);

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
    const text = renderRecap({
        checkpoint: null,
        lost: findLostMessages(log, kept),
    });

    await $.session.append({
        message: { type: 'user', content: [{ type: 'text', text }] },
        agentId,
    });
}
