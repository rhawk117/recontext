import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import { buildCallKey } from '../../src/core/usage/call_key.ts';
import {
    addCounts,
    describeCompaction,
    describeTrim,
    readCounts,
    renderCounts,
} from '../../src/core/usage/counts.ts';
import { planOf } from '../support/arbitraries.ts';

const KEYS = [
    'trims',
    'clearedResults',
    'clearedTokens',
    'refetches',
    'chosenCompactions',
    'automaticCompactions',
    'manualCompactions',
] as const;

function key(): fc.Arbitrary<(typeof KEYS)[number]> {
    return fc.constantFrom(...KEYS);
}

function pair(): fc.Arbitrary<[number, number]> {
    return fc.tuple(fc.nat(), fc.nat());
}

describe('addCounts', { tags: ['core', 'property'] }, () => {
    test.prop([key(), pair()])(
        'adds to one count and leaves the others',
        (counted, [first, second]) => {
            const before = readCounts({ [counted]: first });
            const after = addCounts(before, { [counted]: second });
            const zeros = KEYS.map((name) => [name, 0] as const);

            expect(after).toEqual({
                ...Object.fromEntries(zeros),
                [counted]: first + second,
            });
        },
    );
});

describe('counts', { tags: ['core', 'unit'] }, () => {
    const broken = [
        { name: 'nothing', stored: null },
        { name: 'text', stored: 'x' },
        { name: 'a broken count', stored: { trims: 'many' } },
    ];

    test.each(broken)('starts from zero with $name stored', ({ stored }) => {
        expect(readCounts(stored).trims).toBe(0);
    });

    test('counts a trim', () => {
        const plan = planOf(400, 500);

        expect(describeTrim(plan)).toEqual({
            trims: 1,
            clearedResults: 2,
            clearedTokens: 900,
        });
    });

    test('counts each kind of compaction apart', () => {
        expect([
            describeCompaction('plugin', true),
            describeCompaction('manual', false),
            describeCompaction('auto', false),
            describeCompaction('plugin', false),
        ]).toEqual([
            { chosenCompactions: 1 },
            { manualCompactions: 1 },
            { automaticCompactions: 1 },
            { automaticCompactions: 1 },
        ]);
    });

    test('knows a repeated call by its text arguments and the size of its answer', () => {
        const input = { path: 'src', pattern: 'x', limit: 5 };
        const turned = { limit: 9, pattern: 'x', path: 'src' };
        const call = { tool: 'Grep', answer: 'found' };

        expect([
            buildCallKey({ ...call, input }),
            buildCallKey({ ...call, input: turned }),
            buildCallKey({ ...call, input, answer: 'none' }),
        ]).toEqual([
            'Grep\n5\npath=src\npattern=x',
            'Grep\n5\npath=src\npattern=x',
            'Grep\n4\npath=src\npattern=x',
        ]);
    });

    test('reports the share fetched again', () => {
        const counts = {
            trims: 3,
            clearedResults: 61,
            clearedTokens: 210_400,
            refetches: 4,
            chosenCompactions: 5,
            automaticCompactions: 2,
            manualCompactions: 1,
        };

        expect(renderCounts(counts)).toBe(
            [
                'recontext, all sessions so far',
                '',
                'Trims: 3, clearing 61 tool results (about 210k tokens)',
                'Fetched again later: 4 of 61 (7%). If this is high, raise keepRecent',
                'Compactions: 5 chosen by Claude, 2 automatic, 1 by you. If most are automatic, lower compactPercent',
            ].join('\n'),
        );
    });

    test('reports zero before the first trim', () => {
        const none = readCounts(null);

        expect(renderCounts(none)).toContain('0 of 0 (0%)');
    });
});
