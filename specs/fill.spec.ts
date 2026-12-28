import { test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import {
    describeFill,
    formatTokens,
    isHigher,
    levelOf,
    percentOf,
} from '../src/core/fill.ts';
import type { Level } from '../src/core/fill.ts';
import { DEFAULT_SETTINGS } from '../src/core/settings.ts';
import { fill, settings } from './support/arbitraries.ts';

const LEVELS: readonly Level[] = ['calm', 'notice', 'trim', 'compact'];

function countBelow(level: Level): number {
    return LEVELS.filter((previous) => isHigher(level, previous)).length;
}

describe('levelOf', { tags: ['core', 'property'] }, () => {
    test.prop([fill(), settings()])(
        'counts how many thresholds the fill has reached',
        (current, chosen) => {
            const percent = percentOf(current);
            const thresholds = [
                chosen.noticePercent,
                chosen.trimPercent,
                chosen.compactPercent,
            ];
            const reached = thresholds.filter((limit) => percent >= limit);

            expect(levelOf(current, chosen)).toBe(LEVELS[reached.length]);
        },
    );
});

describe('fill', { tags: ['core', 'unit'] }, () => {
    test('ranks the levels in the order they are reached', () => {
        const higher = LEVELS.map((level) => countBelow(level));

        expect(higher).toEqual([0, 1, 2, 3]);
    });

    test('states the exact use, the limit and the percentage', () => {
        expect(describeFill({ tokens: 183_600, limit: 367_000 })).toBe(
            'Context: 184k of 367k tokens used (50%).',
        );
    });

    test('reaches a level at its threshold, not past it', () => {
        const levels = [49, 50, 70, 85].map((tokens) =>
            levelOf({ tokens, limit: 100 }, DEFAULT_SETTINGS),
        );

        expect(levels).toEqual(LEVELS);
    });

    const sizes = [
        { tokens: 999, text: '999' },
        { tokens: 1000, text: '1k' },
        { tokens: 95_400, text: '95k' },
    ];

    test.each(sizes)('writes $tokens tokens as $text', ({ tokens, text }) => {
        expect(formatTokens(tokens)).toBe(text);
    });
});
