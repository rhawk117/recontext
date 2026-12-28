import { describeFill, formatTokens, levelOf } from './fill';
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

const SMALLEST_TRIM_SHARE = 0.1;

export const QUEUED =
    'Queued. End your turn now with one short line. This runs as soon as the turn ends, and then you are resumed with your next step.';

export function isWorthTrimming(trim: Trim, fill: Fill): boolean {
    return trim.tokens > 0 && trim.tokens >= fill.tokens * SMALLEST_TRIM_SHARE;
}

export function findCompactProblem(
    fill: Fill | null,
    settings: Settings,
): string | null {
    if (fill === null) {
        return 'The context size is not known yet, so nothing was queued. Carry on with the task.';
    }

    if (levelOf(fill, settings) === 'calm') {
        return `${describeFill(fill)} There is plenty of room, so nothing was queued. Carry on with the task.`;
    }

    return null;
}

export function findTrimProblem(
    { fill, trim }: TrimRequest,
    settings: Settings,
): string | null {
    const problem = findCompactProblem(fill, settings);

    if (problem !== null || fill === null) {
        return problem;
    }

    if (isWorthTrimming(trim, fill)) {
        return null;
    }

    const size = formatTokens(trim.tokens);

    return `Only about ${size} tokens of old tool results can be cleared, too little to be worth rebuilding the prompt cache. Nothing was queued. Use the compact tool if you need room.`;
}

export function resumeAfterTrim(trim: Trim, next: string): string {
    const size = formatTokens(trim.tokens);

    return `Cleared ${trim.results} old tool results, about ${size} tokens. Everything else is still in your context. Continue with your next step: ${next}`;
}

export function resumeAfterCompact(next: string): string {
    return `The conversation was compacted and your checkpoint is back in your context. Continue with your next step: ${next}`;
}

export function resumeAfterFailure(reason: string, next: string): string {
    return `The context was left as it was: ${reason}. Continue with your next step: ${next}`;
}
