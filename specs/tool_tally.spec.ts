import { test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import { rankTools, totalCalls } from '../src/core/tool_tally.ts';
import type { ToolTally } from '../src/core/tool_tally.ts';
import { tallyOf, toolCalls } from './support/arbitraries.ts';

function occurrences(calls: readonly string[], tool: string): number {
    return calls.filter((call) => call === tool).length;
}

function countsAt(tally: ToolTally, level: number): ToolTally {
    return tally.filter((count) => count.calls === level);
}

describe('countTool', { tags: ['core', 'property'] }, () => {
    test.prop([toolCalls()])(
        'holds one entry per tool, in first-use order, with its exact count',
        (calls) => {
            const names = [...new Set(calls)];
            const expected = names.map((tool) => ({
                tool,
                calls: occurrences(calls, tool),
            }));

            expect(tallyOf(calls)).toEqual(expected);
        },
    );
});

describe('totalCalls', { tags: ['core', 'property'] }, () => {
    test.prop([toolCalls()])('equals the number of calls counted', (calls) => {
        const tally = tallyOf(calls);

        expect(totalCalls(tally)).toBe(calls.length);
    });
});

describe('rankTools', { tags: ['core', 'property'] }, () => {
    test.prop([toolCalls()])(
        'orders by calls, most first, and keeps first-use order for ties',
        (calls) => {
            const tally = tallyOf(calls);
            const levels = tally.map((count) => count.calls);
            const highest = Math.max(0, ...levels);
            const descending = Array.from(
                { length: highest },
                (_, offset) => highest - offset,
            );
            const expected = descending.flatMap((level) =>
                countsAt(tally, level),
            );

            expect(rankTools(tally)).toEqual(expected);
        },
    );
});
