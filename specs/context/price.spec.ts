import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import {
    findPrice,
    priceReading,
    priceRestart,
} from '../../src/core/context/price.ts';
import type { Price, Restart } from '../../src/core/context/price.ts';

const OPUS: Price = { input: 4, output: 20, read: 0.2 };
const MOST_TOKENS = 1_000_000;

function restart(): fc.Arbitrary<Restart> {
    return fc.record({
        tokens: fc.nat({ max: MOST_TOKENS }),
        written: fc.nat({ max: MOST_TOKENS }),
        ttl: fc.constantFrom('1h', '5m'),
    });
}

describe('priceRestart', { tags: ['core', 'property'] }, () => {
    test.prop([restart(), fc.nat({ max: MOST_TOKENS })])(
        'never falls when the restart is larger',
        (smaller, more) => {
            const larger = { ...smaller, tokens: smaller.tokens + more };

            expect(priceRestart(larger, OPUS)).toBeGreaterThanOrEqual(
                priceRestart(smaller, OPUS),
            );
        },
    );
});

describe('prices', { tags: ['core', 'unit'] }, () => {
    test('knows the current models by their id', () => {
        const models = [
            'claude-opus-5-6',
            'claude-opus-5-5[1m]',
            'claude-sonnet-5-6',
            'claude-sonnet-5-5',
            'claude-fable-5-2',
            'claude-fable-5-1',
            'claude-haiku-5-5',
        ];

        expect(models.map((model) => findPrice(model))).toEqual([
            OPUS,
            OPUS,
            { input: 2, output: 10, read: 0.1 },
            { input: 2, output: 10, read: 0.1 },
            { input: 8, output: 40, read: 0.2 },
            { input: 10, output: 50, read: 0.25 },
            null,
        ]);
    });

    test('takes one million tokens as the unit', () => {
        expect(priceReading(MOST_TOKENS, OPUS)).toBe(0.2);
    });

    test('charges what is written and what is not cached yet', () => {
        const large = { tokens: 80_000, written: 6000 };
        const cached = { tokens: 11_000, written: 6000 };

        expect([
            priceRestart({ ...large, ttl: '1h' }, OPUS),
            priceRestart({ ...large, ttl: '5m' }, OPUS),
            priceRestart({ ...cached, ttl: '1h' }, OPUS),
        ]).toEqual([0.664, 0.46, 0.12]);
    });
});
