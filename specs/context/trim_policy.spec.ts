import { test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import type { TrimPlan } from '../../src/core/context/trim.ts';
import {
    describeSmallTrim,
    isWorthTrimming,
    PLENTY_OF_ROOM,
} from '../../src/core/context/trim_policy.ts';
import { planOf } from '../support/arbitraries.ts';

const FILL = { tokens: 100_000, limit: 200_000 };
const NOTHING: TrimPlan = [];

describe('trim policy', { tags: ['core', 'unit'] }, () => {
    test('says why nothing was queued, and what to do instead', () => {
        expect([
            PLENTY_OF_ROOM,
            describeSmallTrim('trim'),
            describeSmallTrim('compact'),
        ]).toEqual([
            'Nothing was queued, because there is plenty of room. Carry on with the task.',
            'Nothing was queued, because clearing old tool results would free too little. Carry on with the task.',
            'Nothing was queued, because clearing old tool results would free too little. Call mcp__recontext__compact instead.',
        ]);
    });

    test('trims from two fifths of the context up, and never for nothing', () => {
        const under = planOf(39_999);
        const exact = planOf(20_000, 20_000);

        expect([
            isWorthTrimming(under, FILL),
            isWorthTrimming(exact, FILL),
            isWorthTrimming(NOTHING, { ...FILL, tokens: 0 }),
        ]).toEqual([false, true, false]);
    });
});
