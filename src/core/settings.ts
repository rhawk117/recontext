import { readWholeNumber } from './input';
import type { Fields } from './input';

export interface Settings {
    readonly trimPercent: number;
    readonly compactPercent: number;
    readonly keepRecent: number;
    readonly unusedDays: number;
}

export const DEFAULT_SETTINGS: Settings = {
    trimPercent: 70,
    compactPercent: 85,
    keepRecent: 10,
    unusedDays: 30,
};

const FULL_PERCENT = 100;

function readPositive(value: unknown, fallback: number): number {
    const requested = readWholeNumber(value);

    if (requested === null || requested < 1) {
        return fallback;
    }

    return requested;
}

function hasRisingLevels(settings: Settings): boolean {
    return (
        settings.trimPercent < settings.compactPercent &&
        settings.compactPercent < FULL_PERCENT
    );
}

function readDays(value: unknown): number {
    const requested = readWholeNumber(value);

    if (requested === null || requested < 0) {
        return DEFAULT_SETTINGS.unusedDays;
    }

    return requested;
}

export function readSettings(options: Fields): Settings {
    const { trimPercent, compactPercent, keepRecent } = DEFAULT_SETTINGS;
    const requested = {
        trimPercent: readPositive(options['trimPercent'], trimPercent),
        compactPercent: readPositive(options['compactPercent'], compactPercent),
        keepRecent: readPositive(options['keepRecent'], keepRecent),
        unusedDays: readDays(options['unusedDays']),
    };

    if (hasRisingLevels(requested)) {
        return requested;
    }

    return { ...requested, trimPercent, compactPercent };
}
