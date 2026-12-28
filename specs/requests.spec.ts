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

const LARGE = { messages: [], results: 42, tokens: 95_000 };
const SMALL = { messages: [], results: 3, tokens: 5000 };
const NOTHING = { messages: [], results: 0, tokens: 0 };

const ROOMY_ANSWER =
    'Context: 100k of 367k tokens used (27%). There is plenty of room, so nothing was queued. Carry on with the task.';
const UNKNOWN_ANSWER =
    'The context size is not known yet, so nothing was queued. Carry on with the task.';

describe('requests', { tags: ['core', 'unit'] }, () => {
    const compactCases = [
        { name: 'an unknown size', fill: null, problem: UNKNOWN_ANSWER },
        { name: 'plenty of room', fill: ROOMY, problem: ROOMY_ANSWER },
        { name: 'a filling window', fill: FILLING, problem: null },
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
            problem: UNKNOWN_ANSWER,
        },
        {
            name: 'plenty of room',
            request: { fill: ROOMY, trim: LARGE },
            problem: ROOMY_ANSWER,
        },
        {
            name: 'little to clear',
            request: { fill: FILLING, trim: SMALL },
            problem:
                'Only about 5k tokens of old tool results can be cleared, too little to be worth rebuilding the prompt cache. Nothing was queued. Use the compact tool if you need room.',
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

    test('trims from a tenth of the context up, and never for nothing', () => {
        const fill = { tokens: 50_000, limit: 100_000 };
        const empty = { tokens: 0, limit: 100_000 };

        expect([
            isWorthTrimming({ ...SMALL, tokens: 4999 }, fill),
            isWorthTrimming({ ...SMALL, tokens: 5000 }, fill),
            isWorthTrimming(NOTHING, empty),
        ]).toEqual([false, true, false]);
    });

    test('resumes with what happened and the next step', () => {
        expect([
            resumeAfterTrim(LARGE, 'run the tests'),
            resumeAfterCompact('run the tests'),
            resumeAfterFailure('a hook said no', 'run the tests'),
        ]).toEqual([
            'Cleared 42 old tool results, about 95k tokens. Everything else is still in your context. Continue with your next step: run the tests',
            'The conversation was compacted and your checkpoint is back in your context. Continue with your next step: run the tests',
            'The context was left as it was: a hook said no. Continue with your next step: run the tests',
        ]);
    });
});
