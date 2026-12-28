const KEEP_THESE =
    'Keep every limit, request and correction the user gave, in their own words. Keep the reasons behind decisions, exact error messages, and the exact change each unfinished edit still needs.';

export function extendInstructions(given: string | null): string {
    if (given === null) {
        return KEEP_THESE;
    }

    return `${given}\n\n${KEEP_THESE}`;
}
