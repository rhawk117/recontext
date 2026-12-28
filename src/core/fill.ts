import type { Settings } from './settings';

export interface Fill {
    readonly tokens: number;
    readonly limit: number;
}

export type Level = 'calm' | 'trim' | 'compact';

const RANKS: Readonly<Record<Level, number>> = {
    calm: 0,
    trim: 1,
    compact: 2,
};

const FULL_PERCENT = 100;

export function levelOf(fill: Fill, settings: Settings): Level {
    const percent = (fill.tokens / fill.limit) * FULL_PERCENT;

    if (percent >= settings.compactPercent) {
        return 'compact';
    }

    return percent >= settings.trimPercent ? 'trim' : 'calm';
}

export function isHigher(level: Level, previous: Level): boolean {
    return RANKS[level] > RANKS[previous];
}
