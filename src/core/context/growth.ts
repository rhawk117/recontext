import type { Fill } from './fill';

const SMALLEST_HINT_TOKENS = 72_000;
const HINT_SHARE = 0.25;
const COMPACT_AGAIN_TOKENS = 20_000;

export const NOT_MEASURED = 0;

export const JUST_COMPACTED =
    'Your checkpoint is saved. Nothing was compacted, because that has just happened, so the request to compact that you still see is done. Carry on with your next step.';

export function isNewWorkHintDue(
    { tokens, limit }: Fill,
    settledTokens: number,
): boolean {
    return (
        tokens >= SMALLEST_HINT_TOKENS &&
        tokens - settledTokens >= limit * HINT_SHARE
    );
}

export function isJustCompacted(
    tokens: number,
    compactedTokens: number | null,
): boolean {
    return (
        compactedTokens !== null &&
        tokens - compactedTokens < COMPACT_AGAIN_TOKENS
    );
}
