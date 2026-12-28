import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import {
    addCompaction,
    nameCompaction,
    readCounts,
    renderCounts,
} from '../../src/core/usage/counts.ts';

const KEYS = [
    'chosenCompactions',
    'automaticCompactions',
    'manualCompactions',
] as const;

describe('addCompaction', { tags: ['core', 'property'] }, () => {
    test.prop([fc.constantFrom(...KEYS), fc.nat()])(
        'adds one to one count and leaves the others',
        (kind, before) => {
            const zeros = KEYS.map((name) => [name, 0] as const);

            const counts = readCounts({ [kind]: before });

            expect(addCompaction(counts, kind)).toEqual({
                ...Object.fromEntries(zeros),
                [kind]: before + 1,
            });
        },
    );
});

describe('counts', { tags: ['core', 'unit'] }, () => {
    const broken = [
        { name: 'nothing', stored: null },
        { name: 'text', stored: 'x' },
        { name: 'a broken count', stored: { chosenCompactions: 'many' } },
    ];

    test.each(broken)('starts from zero with $name stored', ({ stored }) => {
        expect(readCounts(stored).chosenCompactions).toBe(0);
    });

    test('tells the kinds of compaction apart', () => {
        expect([
            nameCompaction('plugin', true),
            nameCompaction('manual', false),
            nameCompaction('auto', false),
            nameCompaction('plugin', false),
        ]).toEqual([
            'chosenCompactions',
            'manualCompactions',
            'automaticCompactions',
            'automaticCompactions',
        ]);
    });

    test('reports each kind', () => {
        const counts = {
            chosenCompactions: 5,
            automaticCompactions: 2,
            manualCompactions: 1,
        };

        expect(renderCounts(counts)).toBe(
            'recontext, all sessions so far\n\nCompactions: 5 chosen by Claude, 2 automatic, 1 by you. If most are automatic, lower compactPercent',
        );
    });
});
