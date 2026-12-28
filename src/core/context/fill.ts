import type { Settings } from '../settings';

export interface Fill {
    readonly tokens: number;
    readonly limit: number;
}

const LEVELS = ['calm', 'save', 'compact'] as const;

export type FillLevel = (typeof LEVELS)[number];

const FULL_PERCENT = 100;
const ROOM_PAST_DEFAULT_LIMIT = 13_000;

export function applyOverride(limit: number, override: string | null): number {
    const percent = Number(override);

    if (Number.isNaN(percent) || percent <= 0) {
        return limit;
    }

    const requested =
        ((limit + ROOM_PAST_DEFAULT_LIMIT) * percent) / FULL_PERCENT;

    return Math.min(limit, Math.floor(requested));
}

export function findLevel(fill: Fill, settings: Settings): FillLevel {
    const percent = (fill.tokens / fill.limit) * FULL_PERCENT;

    if (percent >= settings.compactPercent) {
        return 'compact';
    }

    if (percent >= settings.savePercent) {
        return 'save';
    }

    return 'calm';
}

export function isHigher(level: FillLevel, previous: FillLevel): boolean {
    return LEVELS.indexOf(level) > LEVELS.indexOf(previous);
}
