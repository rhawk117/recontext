import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import {
    measurePrice,
    priceReading,
    priceRestart,
    weighTokens,
} from '../../src/core/context/price.ts';
import type { Price, Request, Restart } from '../../src/core/context/price.ts';

const MOST_TOKENS = 1_000_000;
const OPUS: Price = { fresh: 4 / MOST_TOKENS, read: 0.2 / MOST_TOKENS };

const FIRST = { fresh: 60_000, read: 0 };
const SECOND = { fresh: 6000, read: 30_000 };
const THIRD = { fresh: 100_000, read: 32_000 };

const HAIKU_STEPS: readonly Request[] = [
    { dollars: 419.79 / MOST_TOKENS, fresh: 1162, read: 30_359 },
    { dollars: 1087.49 / MOST_TOKENS, fresh: 7839, read: 30_359 },
    { dollars: 1322.5 / MOST_TOKENS, fresh: 9829, read: 33_960 },
];

const BESIDE_A_SUBAGENT: Request = {
    dollars: 3070 / MOST_TOKENS,
    fresh: 2044,
    read: 43_754,
};

interface Work {
    readonly fresh: number;
    readonly read: number;
}

function restart(): fc.Arbitrary<Restart> {
    return fc.record({
        tokens: fc.nat({ max: MOST_TOKENS }),
        written: fc.nat({ max: MOST_TOKENS }),
        ttl: fc.constantFrom('1h', '5m'),
    });
}

function price(): fc.Arbitrary<Price> {
    const dollars = fc.integer({ min: 1, max: 1000 });
    const share = fc.integer({ min: 1, max: 90 });

    return fc.tuple(dollars, share).map(([fresh, percent]) => ({
        fresh: fresh / MOST_TOKENS,
        read: (fresh * percent) / 100 / MOST_TOKENS,
    }));
}

function work(): fc.Arbitrary<readonly Work[]> {
    const tokens = fc.integer({ min: 1000, max: MOST_TOKENS });

    return fc.tuple(tokens, tokens, tokens).map(([first, second, read]) => [
        { fresh: first, read: 0 },
        { fresh: second, read },
        { fresh: first, read },
    ]);
}

function pay(paid: Price, { fresh, read }: Work): Request {
    return { dollars: fresh * paid.fresh + read * paid.read, fresh, read };
}

describe('measurePrice', { tags: ['core', 'property'] }, () => {
    test.prop([price(), work()])(
        'finds the price that three requests were paid at',
        (paid, done) => {
            const requests = done.map((each) => pay(paid, each));
            const found = measurePrice(requests);

            expect(found?.fresh).toBeCloseTo(paid.fresh, 10);
            expect(found?.read).toBeCloseTo(paid.read, 10);
        },
    );
});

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
    test('finds the list price of Haiku in three real steps', () => {
        const found = measurePrice(HAIKU_STEPS);

        expect(found?.fresh).toBeCloseTo(0.1 / MOST_TOKENS, 11);
        expect(found?.read).toBeCloseTo(0.01 / MOST_TOKENS, 11);
    });

    test('takes no price from fewer than three requests', () => {
        const two = [pay(OPUS, FIRST), pay(OPUS, SECOND)];

        expect(measurePrice(two)).toBeNull();
    });

    test('takes no price when a subagent ran beside a step', () => {
        const steps = [...HAIKU_STEPS.slice(1), BESIDE_A_SUBAGENT];

        expect(measurePrice(steps)).toBeNull();
    });

    test('takes no price that one of the requests contradicts', () => {
        const first = pay(OPUS, FIRST);
        const dearer = { ...first, dollars: first.dollars * 1.01 };
        const others = [pay(OPUS, SECOND), pay(OPUS, THIRD)];

        expect(measurePrice([first, ...others])).not.toBeNull();
        expect(measurePrice([dearer, ...others])).toBeNull();
    });

    test('takes no price when only a small request contradicts it', () => {
        const small = pay(OPUS, { fresh: 100, read: 1000 });
        const doubled = { ...small, dollars: small.dollars * 2 };
        const others = [pay(OPUS, SECOND), pay(OPUS, THIRD)];

        expect(measurePrice([small, ...others])).not.toBeNull();
        expect(measurePrice([doubled, ...others])).toBeNull();
    });

    test('takes no price where reading is free or dearer than writing', () => {
        const odd = [
            { fresh: OPUS.fresh, read: 0 },
            { fresh: OPUS.read, read: OPUS.fresh },
        ];
        const measured = odd.map((paid) => {
            const others = [pay(paid, SECOND), pay(paid, THIRD)];

            return measurePrice([pay(paid, FIRST), ...others]);
        });

        expect(measured).toEqual([null, null]);
    });

    test('weighs output five times and a write by how long it is kept', () => {
        const counts = { input: 3, cached: 1000, output: 100 };

        expect([
            weighTokens({ ...counts, ttl: '1h' }),
            weighTokens({ ...counts, ttl: '5m' }),
        ]).toEqual([2503, 1753]);
    });

    test('charges what is written and what is not cached yet', () => {
        const large = { tokens: 80_000, written: 6000 };
        const cached = { tokens: 11_000, written: 6000 };

        expect(priceRestart({ ...large, ttl: '1h' }, OPUS)).toBeCloseTo(0.664);
        expect(priceRestart({ ...large, ttl: '5m' }, OPUS)).toBeCloseTo(0.46);
        expect(priceRestart({ ...cached, ttl: '1h' }, OPUS)).toBeCloseTo(0.12);
        expect(priceReading(MOST_TOKENS, OPUS)).toBeCloseTo(0.2);
    });
});
