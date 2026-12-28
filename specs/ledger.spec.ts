import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import {
    addEntry,
    describeCompaction,
    describeTrim,
    fingerprint,
    renderLedger,
} from '../src/core/ledger.ts';
import { usesOf } from './support/arbitraries.ts';

const KEYS = [
    'trims',
    'clearedResults',
    'clearedTokens',
    'fetchedAgain',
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

describe('addEntry', { tags: ['core', 'property'] }, () => {
    test.prop([key(), pair()])(
        'adds to one count and leaves the others',
        (counted, [first, second]) => {
            const before = addEntry(null, { [counted]: first });
            const after = addEntry(before, { [counted]: second });
            const zeros = KEYS.map((name) => [name, 0] as const);

            expect(after).toEqual({
                ...Object.fromEntries(zeros),
                [counted]: first + second,
            });
        },
    );
});

describe('ledger', { tags: ['core', 'unit'] }, () => {
    const broken = [
        { name: 'nothing', stored: null },
        { name: 'text', stored: 'x' },
        { name: 'a broken count', stored: { trims: 'many' } },
    ];

    test.each(broken)('starts from zero with $name stored', ({ stored }) => {
        expect(addEntry(stored, { trims: 1 }).trims).toBe(1);
    });

    test('counts a trim', () => {
        const trim = { messages: [], cleared: usesOf(3), tokens: 900 };

        expect(describeTrim(trim)).toEqual({
            trims: 1,
            clearedResults: 3,
            clearedTokens: 900,
        });
    });

    test('counts each kind of compaction apart', () => {
        const kinds = ['plugin', 'manual', 'auto'];

        expect(kinds.map((kind) => describeCompaction(kind))).toEqual([
            { chosenCompactions: 1 },
            { manualCompactions: 1 },
            { automaticCompactions: 1 },
        ]);
    });

    test('knows the same call by its text arguments, in any order', () => {
        const input = { path: 'src', pattern: 'x', limit: 5 };
        const event = {
            tool: 'Grep',
            tool_use_id: 'b',
            agentId: 'c',
            pattern: 'x',
            path: 'src',
        };

        expect(fingerprint({ tool: 'Grep', input })).toBe(
            'Grep\npath=src\npattern=x',
        );
        expect(fingerprint({ tool: 'Grep', input: event })).toBe(
            'Grep\npath=src\npattern=x',
        );
    });

    test('reports the share fetched again', () => {
        const stored = {
            trims: 3,
            clearedResults: 61,
            clearedTokens: 210_400,
            fetchedAgain: 4,
            chosenCompactions: 5,
            automaticCompactions: 2,
            manualCompactions: 1,
        };

        expect(renderLedger(stored)).toBe(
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
        expect(renderLedger(null)).toContain('0 of 0 (0%)');
    });
});
