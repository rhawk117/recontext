import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import {
    addOne,
    nameCompaction,
    readCounts,
    renderCounts,
} from '../../src/core/usage/counts.ts';

const KEYS = ['clears', 'automaticCompactions', 'manualCompactions'] as const;

describe('addOne', { tags: ['core', 'property'] }, () => {
    test.prop([fc.constantFrom(...KEYS), fc.nat()])(
        'adds one to one count and leaves the others',
        (kind, before) => {
            const zeros = KEYS.map((name) => [name, 0] as const);

            const counts = readCounts({ [kind]: before });

            expect(addOne(counts, kind)).toEqual({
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
        { name: 'a broken count', stored: { clears: 'many' } },
    ];

    test.each(broken)('starts from zero with $name stored', ({ stored }) => {
        expect(readCounts(stored).clears).toBe(0);
    });

    test('tells the kinds of compaction apart', () => {
        expect([
            nameCompaction('manual'),
            nameCompaction('auto'),
            nameCompaction('plugin'),
        ]).toEqual([
            'manualCompactions',
            'automaticCompactions',
            'automaticCompactions',
        ]);
    });

    test('reports each kind', () => {
        const counts = {
            clears: 5,
            automaticCompactions: 2,
            manualCompactions: 1,
        };

        expect(renderCounts(counts)).toBe(
            'recontext, all sessions so far\n\nContext cleared by Claude: 5\nCompactions: 2 automatic, 1 by you',
        );
    });
});
