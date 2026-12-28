import { test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import { summarizeTurn } from '../src/core/turn_summary.ts';
import { settings, tallyOf, toolCalls } from './support/arbitraries.ts';

describe('summarizeTurn', { tags: ['core', 'property'] }, () => {
    test.prop([toolCalls(), settings()])(
        'is silent exactly when the turn used fewer calls than the minimum',
        (calls, chosen) => {
            const tally = tallyOf(calls);
            const isSilent = summarizeTurn(tally, chosen) === null;

            expect(isSilent).toBe(calls.length < chosen.minimumCalls);
        },
    );
});

describe('summarizeTurn', { tags: ['core', 'unit'] }, () => {
    const cases = [
        {
            name: 'one call in the singular',
            calls: ['Read'],
            summary: '1 tool call: Read 1',
        },
        {
            name: 'several tools, most used first',
            calls: ['Bash', 'Read', 'Read'],
            summary: '3 tool calls: Read 2, Bash 1',
        },
    ];

    test.each(cases)('describes $name', ({ calls, summary }) => {
        const tally = tallyOf(calls);

        expect(summarizeTurn(tally, { minimumCalls: 1 })).toBe(summary);
    });
});
