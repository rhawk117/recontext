import type { Settings } from './settings';

export interface Fill {
    readonly tokens: number;
    readonly limit: number;
}

export type Level = 'calm' | 'notice' | 'trim' | 'compact';

const RANKS: Readonly<Record<Level, number>> = {
    calm: 0,
    notice: 1,
    trim: 2,
    compact: 3,
};

const FULL_PERCENT = 100;
const TOKENS_PER_THOUSAND = 1000;

export function percentOf(fill: Fill): number {
    return Math.floor((fill.tokens / fill.limit) * FULL_PERCENT);
}

export function levelOf(fill: Fill, settings: Settings): Level {
    const percent = percentOf(fill);

    if (percent >= settings.compactPercent) {
        return 'compact';
    }

    if (percent >= settings.trimPercent) {
        return 'trim';
    }

    return percent >= settings.noticePercent ? 'notice' : 'calm';
}

export function isHigher(level: Level, previous: Level): boolean {
    return RANKS[level] > RANKS[previous];
}

export function formatTokens(tokens: number): string {
    return tokens < TOKENS_PER_THOUSAND
        ? String(tokens)
        : `${Math.round(tokens / TOKENS_PER_THOUSAND)}k`;
}

export function describeFill(fill: Fill): string {
    const used = formatTokens(fill.tokens);
    const limit = formatTokens(fill.limit);

    return `Context: ${used} of ${limit} tokens used (${percentOf(fill)}%).`;
}
