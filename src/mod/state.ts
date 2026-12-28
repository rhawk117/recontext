import { atom, read, update } from 'claude-code';
import type { Atom, EngineInterface } from 'claude-code';

import type { Checkpoint } from '../core/checkpoint';
import type { Level } from '../core/fill';
import type { PendingAction } from '../core/requests';
import { addWords, NO_WORDS } from '../core/words';
import type { Words } from '../core/words';

const announced: Atom<Level> = atom(
    { plugin: 'recontext', key: 'announced' },
    'calm',
);

const canResume: Atom<boolean> = atom(
    { plugin: 'recontext', key: 'canResume' },
    false,
);

const savedCheckpoint: Atom<Checkpoint | null> = atom(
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
): Promise<Checkpoint | null> {
    return read($, savedCheckpoint);
}

export async function writeCheckpoint(
    $: EngineInterface,
    checkpoint: Checkpoint,
): Promise<void> {
    await update($, savedCheckpoint, () => checkpoint, { lasts: 'transcript' });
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

export function readWords($: EngineInterface): Promise<Words> {
    return read($, words);
}

export async function recordWords(
    $: EngineInterface,
    said: string,
): Promise<void> {
    await update($, words, (current) => addWords(current, said), {
        lasts: 'transcript',
    });
}
