import { fc } from '@fast-check/vitest';

import type { Settings } from '../../src/core/settings.ts';
import { countTool } from '../../src/core/tool_tally.ts';
import type { ToolTally } from '../../src/core/tool_tally.ts';

const MAX_MINIMUM_CALLS = 30;

function toolName(): fc.Arbitrary<string> {
    const known = fc.constantFrom('Bash', 'Read', 'Edit', 'Grep');
    const unusual = fc.constantFrom('__proto__', 'constructor', '');
    const arbitrary = fc.string();

    return fc.oneof(known, unusual, arbitrary);
}

export function toolCalls(): fc.Arbitrary<readonly string[]> {
    const name = toolName();

    return fc.array(name);
}

export function tallyOf(calls: readonly string[]): ToolTally {
    const empty: ToolTally = [];

    return calls.reduce((tally, tool) => countTool(tally, tool), empty);
}

function minimumCalls(): fc.Arbitrary<number> {
    return fc.integer({ min: 1, max: MAX_MINIMUM_CALLS });
}

export function settings(): fc.Arbitrary<Settings> {
    return minimumCalls().map((minimum) => ({ minimumCalls: minimum }));
}
