import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import {
    estimateStart,
    isJustFreed,
    isReminderDue,
    JUST_FREED,
    NOT_MEASURED,
} from '../../src/core/context/growth.ts';

const MOST_TOKENS = 1_000_000;

describe('isReminderDue', { tags: ['core', 'property'] }, () => {
    test.prop([fc.nat({ max: MOST_TOKENS }), fc.nat({ max: MOST_TOKENS })], {
        examples: [
            [72_000, 0],
            [71_999, 0],
            [152_000, 80_000],
            [80_000, 90_000],
        ],
    })('comes once 72k tokens were added', (tokens, settled) => {
        expect(isReminderDue(tokens, settled)).toBe(tokens >= settled + 72_000);
    });
});

describe('growth', { tags: ['core', 'unit'] }, () => {
    test('trusts the first answer, but not in a resumed conversation', () => {
        expect([
            estimateStart(41_000, 32_000),
            estimateStart(64_000, 32_000),
            estimateStart(64_001, 32_000),
        ]).toEqual([41_000, 64_000, 32_000]);
    });

    test('takes the context as just freed until 20k tokens have come since', () => {
        expect([
            isJustFreed(78_000, 77_000),
            isJustFreed(96_999, 77_000),
            isJustFreed(97_000, 77_000),
            isJustFreed(0, 77_000),
            isJustFreed(5000, null),
        ]).toEqual([true, true, false, true, false]);
    });

    test('takes the context as just freed while its size is not known yet', () => {
        expect(isJustFreed(NOT_MEASURED, NOT_MEASURED)).toBe(true);
    });

    test('says that the old request to clear is done', () => {
        expect(JUST_FREED).toBe(
            'Nothing was cleared, because your context was freed up a moment ago, so the request to clear it that you still see is done. Carry on with your next step.',
        );
    });
});
