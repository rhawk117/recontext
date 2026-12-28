import { renderCheckpoint, renderNotes } from './checkpoint';
import type { SavedCheckpoint } from './checkpoint';
import { renderWords } from './words';
import type { Words } from './words';

export interface Saved {
    readonly checkpoint: SavedCheckpoint | null;
    readonly words: Words;
}

const GAP =
    'The conversation was just compacted. Tool results and files you no longer see are gone, so check one again before you rely on what the summary or a checkpoint says about it.';

const WORDS =
    'What you were told before the compaction, word for word, oldest first. Earlier requests may already be done:';

const CURRENT = 'Your checkpoint from just before the compaction:';

const OUTDATED =
    'Notes from your last checkpoint. You worked on after saving it, so its goal, state and next step are left out:';

function renderSection(title: string, text: string): string[] {
    return text === '' ? [] : [`${title}\n\n${text}`];
}

function renderSavedCheckpoint(saved: SavedCheckpoint): string[] {
    const { checkpoint, isCurrent } = saved;

    return isCurrent
        ? renderSection(CURRENT, renderCheckpoint(checkpoint))
        : renderSection(OUTDATED, renderNotes(checkpoint));
}

export function renderSaved({ checkpoint, words }: Saved): string {
    const notes = checkpoint === null ? [] : renderSavedCheckpoint(checkpoint);
    const messages = words.said.length === 0 ? '' : renderWords(words);

    return [GAP, ...renderSection(WORDS, messages), ...notes].join('\n\n');
}
