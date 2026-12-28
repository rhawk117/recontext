import { fc } from '@fast-check/vitest';

import type { Fill } from '../../src/core/context/fill.ts';
import type { Settings } from '../../src/core/settings.ts';
import type { Message } from '../../src/core/context/transcript.ts';
import type { TrimPlan } from '../../src/core/context/trim.ts';

const LARGEST_LIMIT = 1_000_000;
const LONGEST_RESULT = 4000;
const CHARACTERS_PER_TOKEN = 4;

export interface Call {
    readonly path: string;
    readonly length: number;
    readonly isError: boolean;
}

export function fill(): fc.Arbitrary<Fill> {
    return fc.record({
        tokens: fc.integer({ min: 0, max: LARGEST_LIMIT }),
        limit: fc.integer({ min: 1, max: LARGEST_LIMIT }),
    });
}

export function settings(): fc.Arbitrary<Settings> {
    const trimPercent = fc.integer({ min: 1, max: 98 });
    const keepRecent = fc.integer({ min: 1, max: 12 });

    return fc.tuple(trimPercent, keepRecent).chain(([trim, recent]) => {
        const compactPercent = fc.integer({ min: trim + 1, max: 99 });

        return compactPercent.map((compact) => ({
            trimPercent: trim,
            compactPercent: compact,
            keepRecent: recent,
        }));
    });
}

export function calls(): fc.Arbitrary<readonly Call[]> {
    const call = fc.record({
        path: fc.constantFrom('src/a.ts', 'src/b.ts', 'docs/c.md'),
        length: fc.integer({ min: 0, max: LONGEST_RESULT }),
        isError: fc.boolean(),
    });

    return fc.array(call, { maxLength: 30 });
}

function exchange(call: Call, index: number): Message[] {
    const id = `call-${index}`;

    return [
        {
            role: 'assistant',
            text: `step ${index}`,
            toolUses: [
                {
                    tool_use_id: id,
                    tool: 'Read',
                    input: { limit: 10, file_path: call.path },
                },
            ],
        },
        {
            role: 'user',
            text: '',
            toolUses: [],
            toolResults: [
                {
                    tool_use_id: id,
                    text: 'x'.repeat(call.length),
                    isError: call.isError,
                },
            ],
        },
    ];
}

export function transcriptOf(made: readonly Call[]): readonly Message[] {
    return made.flatMap((call, index) => exchange(call, index));
}

export function planOf(...tokens: readonly number[]): TrimPlan {
    return tokens.map((count, index) => ({
        call: { tool_use_id: `call-${index}`, tool: 'Read', input: {} },
        result: {
            tool_use_id: `call-${index}`,
            text: 'x'.repeat(count * CHARACTERS_PER_TOKEN),
            isError: false,
        },
    }));
}
