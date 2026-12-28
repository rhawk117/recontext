export interface Settings {
    readonly noticePercent: number;
    readonly trimPercent: number;
    readonly compactPercent: number;
    readonly keepRecent: number;
}

export const DEFAULT_SETTINGS: Settings = {
    noticePercent: 50,
    trimPercent: 70,
    compactPercent: 85,
    keepRecent: 10,
};

const FULL_PERCENT = 100;

function readCount(value: unknown, fallback: number): number {
    return Number.isSafeInteger(value) && Number(value) >= 1
        ? Number(value)
        : fallback;
}

function isRising(settings: Settings): boolean {
    return (
        settings.noticePercent < settings.trimPercent &&
        settings.trimPercent < settings.compactPercent &&
        settings.compactPercent < FULL_PERCENT
    );
}

export function readSettings(
    options: Readonly<Record<string, unknown>>,
): Settings {
    const defaults = DEFAULT_SETTINGS;
    const keepRecent = readCount(options['keepRecent'], defaults.keepRecent);
    const requested = {
        noticePercent: readCount(
            options['noticePercent'],
            defaults.noticePercent,
        ),
        trimPercent: readCount(options['trimPercent'], defaults.trimPercent),
        compactPercent: readCount(
            options['compactPercent'],
            defaults.compactPercent,
        ),
        keepRecent,
    };

    return isRising(requested) ? requested : { ...defaults, keepRecent };
}
