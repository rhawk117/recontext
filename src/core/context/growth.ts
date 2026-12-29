export type Occasion = 'step' | 'request';

const REMINDER_TOKENS = 72_000;
const CLEAR_AGAIN_TOKENS = 20_000;
const MOST_UNLISTED = 2;

export const NOT_MEASURED = 0;

export const JUST_FREED =
    'Nothing was cleared, because your context was freed up a moment ago, so the request to clear it that you still see is done. Carry on with your next step.';

export function estimateStart(
    firstTokens: number,
    listedTokens: number,
): number {
    if (firstTokens > listedTokens * MOST_UNLISTED) {
        return listedTokens;
    }

    return firstTokens;
}

export function isReminderDue(tokens: number, settledTokens: number): boolean {
    return tokens - settledTokens >= REMINDER_TOKENS;
}

export function isJustFreed(
    tokens: number,
    freedTokens: number | null,
): boolean {
    return freedTokens !== null && tokens - freedTokens < CLEAR_AGAIN_TOKENS;
}
