import { test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import type { TrimPlan } from '../../src/core/context/trim.ts';
import {
    findTrimProblem,
    isWorthTrimming,
} from '../../src/core/context/trim_policy.ts';
import { planOf } from '../support/arbitraries.ts';

const FILL = { tokens: 100_000, limit: 200_000 };
const NOTHING: TrimPlan = [];

describe('trim policy', { tags: ['core', 'unit'] }, () => {
    const cases = [
        {
            name: 'plenty of room',
            request: { plan: planOf(50_000), fill: FILL, level: 'calm' },
            problem:
                'Nothing was queued, because there is plenty of room. Carry on with the task.',
        },
        {
            name: 'little to clear',
            request: { plan: planOf(5000), fill: FILL, level: 'trim' },
            problem:
                'Nothing was queued, because clearing old tool results would free too little. Carry on with the task.',
        },
        {
            name: 'little to clear when nearly full',
            request: { plan: planOf(5000), fill: FILL, level: 'compact' },
            problem:
                'Nothing was queued, because clearing old tool results would free too little. Call mcp__recontext__compact instead.',
        },
        {
            name: 'a lot to clear',
            request: { plan: planOf(50_000), fill: FILL, level: 'trim' },
            problem: null,
        },
    ] as const;

    test.each(cases)('answers a request with $name', ({ request, problem }) => {
        expect(findTrimProblem(request)).toBe(problem);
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
