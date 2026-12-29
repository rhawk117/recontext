import { joinSections } from '../sections';
import { renderLog } from './message_log';
import type { MessageLog } from './message_log';

export interface FreshStart {
    readonly note: string;
    readonly log: MessageLog;
    readonly transcriptPath: string;
}

const GAP =
    'The conversation was just compacted, so earlier tool results are gone. What the summary kept from them still holds for everything you have not changed since. Read a file again before you edit it, or for a detail the summary lacks.';

const MESSAGES =
    'What you were told before the compaction, word for word, oldest first. Earlier requests may already be done:';

const CLEARED =
    'You cleared your context, so the conversation and all tool results are gone. Files are as you left them. Read a file again before you edit it.';

const CLEARED_MESSAGES =
    'What you were told before you cleared it, word for word, oldest first. Earlier requests may already be done:';

export const REMINDER_DONE =
    'A context_reminder from before the compaction is out of date. Do not clear your context because of it.';

function renderMessages(title: string, log: MessageLog): string | null {
    if (log.messages.length === 0) {
        return null;
    }

    return `${title}\n\n${renderLog(log)}`;
}

export function renderRecap(lost: MessageLog): string {
    return joinSections([GAP, renderMessages(MESSAGES, lost)]);
}

export function renderFreshStart({
    note,
    log,
    transcriptPath,
}: FreshStart): string {
    return joinSections([
        CLEARED,
        renderMessages(CLEARED_MESSAGES, log),
        `Your note:\n\n${note}`,
        `The conversation before is in ${transcriptPath}, one JSON object per line. Search it for a detail your note lacks. Do not read it whole.`,
    ]);
}
