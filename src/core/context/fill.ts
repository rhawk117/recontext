import type { Settings } from '../settings';

export interface Fill {
    readonly tokens: number;
    readonly limit: number;
}

const LEVELS = ['calm', 'trim', 'compact'] as const;

export type FillLevel = (typeof LEVELS)[number];

const FULL_PERCENT = 100;

export function findLevel(fill: Fill, settings: Settings): FillLevel {
    const percent = (fill.tokens / fill.limit) * FULL_PERCENT;

    if (percent >= settings.compactPercent) {
        return 'compact';
    }

    if (percent >= settings.trimPercent) {
        return 'trim';
    }

    return 'calm';
}

export function isHigher(level: FillLevel, previous: FillLevel): boolean {
    return LEVELS.indexOf(level) > LEVELS.indexOf(previous);
}
