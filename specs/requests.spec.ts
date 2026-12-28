import { test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import {
    findCompactProblem,
    findTrimProblem,
    isWorthTrimming,
    resumeAfterCompact,
    resumeAfterFailure,
    resumeAfterTrim,
} from '../src/core/requests.ts';
import { DEFAULT_SETTINGS } from '../src/core/settings.ts';

const ROOMY = { tokens: 100_000, limit: 367_000 };
const FILLING = { tokens: 270_000, limit: 367_000 };

const NEARLY_FULL = { tokens: 320_000, limit: 367_000 };

const LARGE = { messages: [], results: 42, tokens: 120_000 };
const SMALL = { messages: [], results: 3, tokens: 50_000 };
const NOTHING = { messages: [], results: 0, tokens: 0 };

const PLENTY =
    'Nothing was queued, because there is plenty of room. Carry on with the task.';

const EARLY =
    'Your checkpoint is saved. The compaction was not queued, because there is still room and compacting this early costs more than it saves. Carry on with the task.';

describe('requests', { tags: ['core', 'unit'] }, () => {
    const compactCases = [
        { name: 'an unknown size', fill: null, problem: EARLY },
        { name: 'plenty of room', fill: ROOMY, problem: EARLY },
        { name: 'a filling window', fill: FILLING, problem: EARLY },
        { name: 'a nearly full one', fill: NEARLY_FULL, problem: null },
    ];

    test.each(compactCases)(
        'answers a compact request for $name',
        ({ fill, problem }) => {
            expect(findCompactProblem(fill, DEFAULT_SETTINGS)).toBe(problem);
        },
    );

    const trimCases = [
        {
            name: 'an unknown size',
            request: { fill: null, trim: LARGE },
            problem: PLENTY,
        },
        {
            name: 'plenty of room',
            request: { fill: ROOMY, trim: LARGE },
            problem: PLENTY,
        },
        {
            name: 'little to clear while there is room',
            request: { fill: FILLING, trim: SMALL },
            problem:
                'Nothing was queued, because clearing old tool results would free too little. Carry on with the task.',
        },
        {
            name: 'little to clear in a nearly full window',
            request: { fill: NEARLY_FULL, trim: SMALL },
            problem:
                'Nothing was queued, because clearing old tool results would free too little. Call mcp__recontext__compact instead.',
        },
        {
            name: 'a lot to clear',
            request: { fill: FILLING, trim: LARGE },
            problem: null,
        },
    ];

    test.each(trimCases)(
        'answers a trim request for $name',
        ({ request, problem }) => {
            expect(findTrimProblem(request, DEFAULT_SETTINGS)).toBe(problem);
        },
    );

    test('trims from two fifths of the context up, and never for nothing', () => {
        const fill = { tokens: 50_000, limit: 100_000 };
        const empty = { tokens: 0, limit: 100_000 };

        expect([
            isWorthTrimming({ ...SMALL, tokens: 19_999 }, fill),
            isWorthTrimming({ ...SMALL, tokens: 20_000 }, fill),
            isWorthTrimming(NOTHING, empty),
        ]).toEqual([false, true, false]);
    });

    test('resumes with what happened and the next step', () => {
        expect([
            resumeAfterTrim(LARGE, 'run the tests'),
            resumeAfterCompact('run the tests'),
            resumeAfterFailure('a hook said no', 'run the tests'),
        ]).toEqual([
            'Cleared 42 old tool results. Everything else is still in your context. Continue with your next step: run the tests',
            'The conversation was compacted and your checkpoint is back in your context. Continue with your next step: run the tests',
            'The context was left as it was: a hook said no. Continue with your next step: run the tests',
        ]);
    });
});
