import { test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import {
    applyOverride,
    findLevel,
    isHigher,
} from '../../src/core/context/fill.ts';
import type { FillLevel } from '../../src/core/context/fill.ts';
import { DEFAULT_SETTINGS } from '../../src/core/settings.ts';
import { fill, settings } from '../support/arbitraries.ts';

const LEVELS: readonly FillLevel[] = ['calm', 'save', 'compact'];

function countBelow(level: FillLevel): number {
    return LEVELS.filter((previous) => isHigher(level, previous)).length;
}

describe('findLevel', { tags: ['core', 'property'] }, () => {
    test.prop([fill(), settings()])(
        'counts how many thresholds the fill has reached',
        (current, chosen) => {
            const percent = (current.tokens / current.limit) * 100;
            const thresholds = [chosen.savePercent, chosen.compactPercent];
            const reached = thresholds.filter((limit) => percent >= limit);

            expect(findLevel(current, chosen)).toBe(LEVELS[reached.length]);
        },
    );
});

describe('applyOverride', { tags: ['core', 'unit'] }, () => {
    test('gives the points measured in real sessions at 70%', () => {
        expect([
            applyOverride(167_000, '70'),
            applyOverride(367_000, '70'),
        ]).toEqual([126_000, 266_000]);
    });

    test('never moves the point up', () => {
        expect([
            applyOverride(167_000, '93'),
            applyOverride(167_000, '100'),
        ]).toEqual([167_000, 167_000]);
    });

    test('ignores what is not a percentage', () => {
        const limits = [null, '', 'off', '0', '-5', '101'].map((override) =>
            applyOverride(167_000, override),
        );

        expect(new Set(limits)).toEqual(new Set([167_000]));
    });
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
