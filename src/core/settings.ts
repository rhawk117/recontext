import { readWholeNumber } from './input';
import type { Fields } from './input';

export interface Settings {
    readonly unusedDays: number;
}

export const DEFAULT_SETTINGS: Settings = { unusedDays: 30 };

export function readSettings(options: Fields): Settings {
    const requested = readWholeNumber(options['unusedDays']);

    if (requested === null || requested < 0) {
        return DEFAULT_SETTINGS;
    }

    return { unusedDays: requested };
}
