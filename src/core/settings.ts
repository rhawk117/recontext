export interface Settings {
    readonly minimumCalls: number;
}

export const DEFAULT_SETTINGS: Settings = { minimumCalls: 5 };

function isMinimumCalls(value: unknown): value is number {
    return Number.isSafeInteger(value) && Number(value) >= 1;
}

export function readSettings(
    options: Readonly<Record<string, unknown>>,
): Settings {
    const minimumCalls = options['minimumCalls'];

    return isMinimumCalls(minimumCalls) ? { minimumCalls } : DEFAULT_SETTINGS;
}
