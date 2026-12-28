import { atom, read, update } from 'claude-code';
import type { Atom, EngineInterface } from 'claude-code';

import type { Checkpoint, SavedCheckpoint } from '../core/checkpoint';
import type { Level } from '../core/fill';
import type { PendingAction } from '../core/requests';
import { addWords, NO_WORDS } from '../core/words';
import type { Said, Words } from '../core/words';

const announced: Atom<Level> = atom(
    { plugin: 'recontext', key: 'announced' },
    'calm',
);

const canResume: Atom<boolean> = atom(
    { plugin: 'recontext', key: 'canResume' },
    false,
);

const savedCheckpoint: Atom<SavedCheckpoint | null> = atom(
    { plugin: 'recontext', key: 'checkpoint' },
    null,
);

const limit: Atom<number | null> = atom(
    { plugin: 'recontext', key: 'limit' },
    null,
);

const pending: Atom<PendingAction | null> = atom(
    { plugin: 'recontext', key: 'pending' },
    null,
);

const cleared: Atom<readonly string[]> = atom(
    { plugin: 'recontext', key: 'cleared' },
    [],
);

const hintedAt: Atom<number> = atom(
    { plugin: 'recontext', key: 'hintedAt' },
    0,
);

const words: Atom<Words> = atom(
    { plugin: 'recontext', key: 'words' },
    NO_WORDS,
);

export async function replaceLevel(
    $: EngineInterface,
    level: Level,
): Promise<Level> {
    let previous: Level = level;

    await update($, announced, (current) => {
        previous = current;

        return level;
    });

    return previous;
}

export function readCanResume($: EngineInterface): Promise<boolean> {
    return read($, canResume);
}

export async function writeCanResume(
    $: EngineInterface,
    value: boolean,
): Promise<void> {
    await update($, canResume, () => value);
}

export function readSavedCheckpoint(
    $: EngineInterface,
): Promise<SavedCheckpoint | null> {
    return read($, savedCheckpoint);
}

export async function writeCheckpoint(
    $: EngineInterface,
    checkpoint: Checkpoint,
): Promise<void> {
    await update($, savedCheckpoint, () => ({ checkpoint, isCurrent: true }), {
        lasts: 'transcript',
    });
}

export async function outdateCheckpoint($: EngineInterface): Promise<void> {
    const saved = await read($, savedCheckpoint);

    if (saved === null || !saved.isCurrent) {
        return;
    }

    await update(
        $,
        savedCheckpoint,
        (current) =>
            current === null ? null : { ...current, isCurrent: false },
        { lasts: 'transcript' },
    );
}

export function readHintedAt($: EngineInterface): Promise<number> {
    return read($, hintedAt);
}

export async function writeHintedAt(
    $: EngineInterface,
    tokens: number,
): Promise<void> {
    await update($, hintedAt, () => tokens);
}

export async function addCleared(
    $: EngineInterface,
    calls: readonly string[],
): Promise<void> {
    await update($, cleared, (current) => [...current, ...calls]);
}

export async function takeCleared(
    $: EngineInterface,
    call: string,
): Promise<boolean> {
    let isTaken = false;

    await update($, cleared, (current) => {
        const index = current.indexOf(call);

        isTaken = index !== -1;

        return isTaken ? current.toSpliced(index, 1) : current;
    });

    return isTaken;
}

export function readLimit($: EngineInterface): Promise<number | null> {
    return read($, limit);
}

export async function writeLimit(
    $: EngineInterface,
    tokens: number,
): Promise<void> {
    await update($, limit, () => tokens);
}

export function readPending($: EngineInterface): Promise<PendingAction | null> {
    return read($, pending);
}

export async function writePending(
    $: EngineInterface,
    action: PendingAction | null,
): Promise<void> {
    await update($, pending, () => action);
}

export async function readWords(
    $: EngineInterface,
    agentId: string | null,
): Promise<Words> {
    if (agentId === null) {
        return read($, words);
    }

    const { value } = await $.state.get({
        plugin: 'recontext',
        key: 'task',
        id: agentId,
    });

    return value ?? NO_WORDS;
}

export async function recordWords(
    $: EngineInterface,
    said: Said,
): Promise<void> {
    await update($, words, (current) => addWords(current, said), {
        lasts: 'transcript',
    });
}

export async function recordTask(
    $: EngineInterface,
    agentId: string,
    said: Said,
): Promise<void> {
    const task = await readWords($, agentId);

    await $.state.set(
        { plugin: 'recontext', key: 'task', id: agentId },
        addWords(task, said),
    );
}
