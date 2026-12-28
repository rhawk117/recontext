import { test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import {
    isJustCompacted,
    isNewWorkHintDue,
    JUST_COMPACTED,
    NOT_MEASURED,
} from '../../src/core/context/growth.ts';

const LIMIT = 400_000;

describe('growth', { tags: ['core', 'unit'] }, () => {
    const hintCases = [
        { name: 'too small', tokens: 71_999, settled: 0, limit: 1, due: false },
        {
            name: 'just big enough',
            tokens: 72_000,
            settled: 0,
            limit: 1,
            due: true,
        },
        {
            name: 'under a quarter more',
            tokens: 199_999,
            settled: 100_000,
            limit: LIMIT,
            due: false,
        },
        {
            name: 'a quarter more',
            tokens: 200_000,
            settled: 100_000,
            limit: LIMIT,
            due: true,
        },
        {
            name: 'shrunk',
            tokens: 80_000,
            settled: 90_000,
            limit: LIMIT,
            due: false,
        },
    ];

    test.each(hintCases)(
        'asks about new work: $name',
        ({ tokens, settled, limit, due }) => {
            expect(isNewWorkHintDue({ tokens, limit }, settled)).toBe(due);
        },
    );

    test('takes a compaction as fresh until 20k tokens have come since', () => {
        expect([
            isJustCompacted(78_000, 77_000),
            isJustCompacted(96_999, 77_000),
            isJustCompacted(97_000, 77_000),
            isJustCompacted(0, 77_000),
            isJustCompacted(5000, null),
        ]).toEqual([true, true, false, true, false]);
    });

    test('takes a compaction as fresh while its size is not known yet', () => {
        expect(isJustCompacted(NOT_MEASURED, NOT_MEASURED)).toBe(true);
    });

    test('says that the old request to compact is done', () => {
        expect(JUST_COMPACTED).toBe(
            'Your checkpoint is saved. Nothing was compacted, because that has just happened, so the request to compact that you still see is done. Carry on with your next step.',
        );
    });
});
