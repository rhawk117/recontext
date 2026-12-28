import { atom, read, update } from 'claude-code';
import type { Atom, EngineInterface } from 'claude-code';

import type { Message } from '../core/context/transcript';
import { outdate } from '../core/memory/checkpoint';
import type { Checkpoint, SavedCheckpoint } from '../core/memory/checkpoint';
import {
    addMessage,
    EMPTY_LOG,
    findLostMessages,
} from '../core/memory/message_log';
import type { MessageLog } from '../core/memory/message_log';
import { renderRecap } from '../core/memory/recap';

const savedCheckpoint: Atom<SavedCheckpoint | null> = atom(
    { plugin: 'recontext', key: 'savedCheckpoint' },
    null,
);

const userMessages: Atom<MessageLog> = atom(
    { plugin: 'recontext', key: 'userMessages' },
    EMPTY_LOG,
);

export async function saveCheckpoint(
    $: EngineInterface,
    checkpoint: Checkpoint,
): Promise<void> {
    await update($, savedCheckpoint, () => ({ checkpoint, isCurrent: true }), {
        lasts: 'transcript',
    });
}

export async function outdateCheckpoint($: EngineInterface): Promise<void> {
    const saved = await read($, savedCheckpoint);

    if (saved?.isCurrent === true) {
        await update($, savedCheckpoint, (current) => outdate(current), {
            lasts: 'transcript',
        });
    }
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

    await update(
        $,
        { plugin: 'recontext', key: 'agentTasks', id: agentId },
        (current) => addMessage(current ?? EMPTY_LOG, { sentAt, text }),
    );
}

export async function restoreMain(
    $: EngineInterface,
    kept: readonly Message[],
): Promise<void> {
    const log = await read($, userMessages);
    const text = renderRecap({
        checkpoint: await read($, savedCheckpoint),
        lost: findLostMessages(log, kept),
    });

    await $.session.append({
        message: { type: 'user', content: [{ type: 'text', text }] },
    });
}

export async function restoreAgent(
    $: EngineInterface,
    agentId: string,
    kept: readonly Message[],
): Promise<void> {
    const log = await read($, {
        plugin: 'recontext',
        key: 'agentTasks',
        id: agentId,
    });
    const text = renderRecap({
        checkpoint: null,
        lost: findLostMessages(log ?? EMPTY_LOG, kept),
    });

    await $.session.append({
        message: { type: 'user', content: [{ type: 'text', text }] },
        agentId,
    });
}
