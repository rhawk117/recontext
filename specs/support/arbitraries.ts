import { fc } from '@fast-check/vitest';

import type { Fill } from '../../src/core/context/fill.ts';
import type { Settings } from '../../src/core/settings.ts';

const LARGEST_LIMIT = 1_000_000;

export function fill(): fc.Arbitrary<Fill> {
    return fc.record({
        tokens: fc.integer({ min: 0, max: LARGEST_LIMIT }),
        limit: fc.integer({ min: 1, max: LARGEST_LIMIT }),
    });
}

export function settings(): fc.Arbitrary<Settings> {
    return fc.integer({ min: 1, max: 98 }).chain((savePercent) =>
        fc.record({
            savePercent: fc.constant(savePercent),
            compactPercent: fc.integer({ min: savePercent + 1, max: 99 }),
            unusedDays: fc.integer({ min: 0, max: 365 }),
        }),
    );
}
