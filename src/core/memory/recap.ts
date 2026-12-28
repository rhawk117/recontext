import { joinSections } from '../sections';
import { renderCheckpoint, renderLastingParts } from './checkpoint';
import type { SavedCheckpoint } from './checkpoint';
import { renderLog } from './message_log';
import type { MessageLog } from './message_log';

export interface Recap {
    readonly checkpoint: SavedCheckpoint | null;
    readonly lost: MessageLog;
}

const GAP =
    'The conversation was just compacted. Tool results and files you no longer see are gone, so check one again before you rely on what the summary or a checkpoint says about it.';

const MESSAGES =
    'What you were told before the compaction, word for word, oldest first. Earlier requests may already be done:';

const CURRENT_CHECKPOINT = 'Your checkpoint from just before the compaction:';

const OUTDATED_CHECKPOINT =
    'Notes from your last checkpoint. You worked on after saving it, so its goal, state and next step are left out:';

function renderTitled(title: string, body: string): string | null {
    if (body === '') {
        return null;
    }

    return `${title}\n\n${body}`;
}

function renderLost(lost: MessageLog): string | null {
    if (lost.messages.length === 0) {
        return null;
    }

    return renderTitled(MESSAGES, renderLog(lost));
}

function renderSaved(saved: SavedCheckpoint | null): string | null {
    if (saved === null) {
        return null;
    }

    if (saved.isCurrent) {
        return renderTitled(
            CURRENT_CHECKPOINT,
            renderCheckpoint(saved.checkpoint),
        );
    }

    return renderTitled(
        OUTDATED_CHECKPOINT,
        renderLastingParts(saved.checkpoint),
    );
}

export function renderRecap({ checkpoint, lost }: Recap): string {
    return joinSections([GAP, renderLost(lost), renderSaved(checkpoint)]);
}
