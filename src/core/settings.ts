import { readWholeNumber } from './input';
import type { Fields } from './input';

export interface Settings {
    readonly savePercent: number;
    readonly compactPercent: number;
    readonly unusedDays: number;
}

export const DEFAULT_SETTINGS: Settings = {
    savePercent: 70,
    compactPercent: 85,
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
        settings.savePercent < settings.compactPercent &&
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
    const { savePercent, compactPercent } = DEFAULT_SETTINGS;
    const requested = {
        savePercent: readPositive(options['savePercent'], savePercent),
        compactPercent: readPositive(options['compactPercent'], compactPercent),
        unusedDays: readDays(options['unusedDays']),
    };

    if (hasRisingLevels(requested)) {
        return requested;
    }

    return { ...requested, savePercent, compactPercent };
}
