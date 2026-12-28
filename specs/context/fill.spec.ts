import { test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import { findLevel, isHigher } from '../../src/core/context/fill.ts';
import type { FillLevel } from '../../src/core/context/fill.ts';
import { DEFAULT_SETTINGS } from '../../src/core/settings.ts';
import { fill, settings } from '../support/arbitraries.ts';

const LEVELS: readonly FillLevel[] = ['calm', 'trim', 'compact'];

function countBelow(level: FillLevel): number {
    return LEVELS.filter((previous) => isHigher(level, previous)).length;
}

describe('findLevel', { tags: ['core', 'property'] }, () => {
    test.prop([fill(), settings()])(
        'counts how many thresholds the fill has reached',
        (current, chosen) => {
            const percent = (current.tokens / current.limit) * 100;
            const thresholds = [chosen.trimPercent, chosen.compactPercent];
            const reached = thresholds.filter((limit) => percent >= limit);

            expect(findLevel(current, chosen)).toBe(LEVELS[reached.length]);
        },
    );
});

describe('levels', { tags: ['core', 'unit'] }, () => {
    test('rank in the order they are reached', () => {
        const higher = LEVELS.map((level) => countBelow(level));

        expect(higher).toEqual([0, 1, 2]);
    });

    test('are reached at their threshold, not past it', () => {
        const levels = [69, 70, 85].map((tokens) =>
            findLevel({ tokens, limit: 100 }, DEFAULT_SETTINGS),
        );

        expect(levels).toEqual(LEVELS);
    });
});
