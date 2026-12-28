import { levelOf } from './fill';
import type { Fill } from './fill';
import type { Settings } from './settings';
import type { Trim } from './transcript';

export type PendingAction =
    | {
          readonly kind: 'trim';
          readonly next: string;
          readonly keep: readonly string[];
      }
    | { readonly kind: 'compact'; readonly next: string };

export interface TrimRequest {
    readonly fill: Fill | null;
    readonly trim: Trim;
}

const SMALLEST_TRIM_SHARE = 0.4;

export const QUEUED =
    'Queued. End your turn now with one short line. This runs as soon as the turn ends, and then you are resumed with your next step.';

const PLENTY_OF_ROOM =
    'Nothing was queued, because there is plenty of room. Carry on with the task.';

const TOO_EARLY_TO_COMPACT =
    'Your checkpoint is saved. The compaction was not queued, because there is still room and compacting this early costs more than it saves. Carry on with the task.';

const TOO_LITTLE_TO_TRIM =
    'Nothing was queued, because clearing old tool results would free too little. Carry on with the task.';

const COMPACT_INSTEAD =
    'Nothing was queued, because clearing old tool results would free too little. Call mcp__recontext__compact instead.';

export function isWorthTrimming(trim: Trim, fill: Fill): boolean {
    return trim.results > 0 && trim.tokens >= fill.tokens * SMALLEST_TRIM_SHARE;
}

export function findCompactProblem(
    fill: Fill | null,
    settings: Settings,
): string | null {
    return fill !== null && levelOf(fill, settings) === 'compact'
        ? null
        : TOO_EARLY_TO_COMPACT;
}

export function findTrimProblem(
    { fill, trim }: TrimRequest,
    settings: Settings,
): string | null {
    if (fill === null || levelOf(fill, settings) === 'calm') {
        return PLENTY_OF_ROOM;
    }

    if (isWorthTrimming(trim, fill)) {
        return null;
    }

    return levelOf(fill, settings) === 'compact'
        ? COMPACT_INSTEAD
        : TOO_LITTLE_TO_TRIM;
}

export function resumeAfterTrim(trim: Trim, next: string): string {
    return `Cleared ${trim.results} old tool results. Everything else is still in your context. Continue with your next step: ${next}`;
}

export function resumeAfterCompact(next: string): string {
    return `The conversation was compacted and your checkpoint is back in your context. Continue with your next step: ${next}`;
}

export function resumeAfterFailure(reason: string, next: string): string {
    return `The context was left as it was: ${reason}. Continue with your next step: ${next}`;
}
