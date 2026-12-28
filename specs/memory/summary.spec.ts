import { test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import { extendInstructions } from '../../src/core/memory/summary.ts';

const KEEP_THESE =
    'Keep every limit, request and correction the user gave, in their own words. Keep the reasons behind decisions, exact error messages, and the exact change each unfinished edit still needs.';

describe('extendInstructions', { tags: ['core', 'unit'] }, () => {
    test('asks every summary to keep what the user asked for', () => {
        expect(extendInstructions(null)).toBe(KEEP_THESE);
    });

    test('puts it after instructions already given', () => {
        expect(extendInstructions('Focus on auth')).toBe(
            `Focus on auth\n\n${KEEP_THESE}`,
        );
    });
});
