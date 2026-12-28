import { renderCheckpoint } from './checkpoint';
import type { Checkpoint } from './checkpoint';
import { renderWords } from './words';
import type { Words } from './words';

export interface Saved {
    readonly checkpoint: Checkpoint | null;
    readonly words: Words;
}

const GAP =
    'The conversation was just compacted. Tool results and files you no longer see are gone, so check one again before you rely on what the summary or a checkpoint says about it.';

export function renderSaved({ checkpoint, words }: Saved): string {
    const saved =
        checkpoint === null
            ? ''
            : `Your checkpoint from before the compaction:\n\n${renderCheckpoint(checkpoint)}`;

    return [GAP, renderWords(words), saved]
        .filter((part) => part !== '')
        .join('\n\n');
}
