import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import {
    outdate,
    readCheckpoint,
    renderCheckpoint,
    renderLastingParts,
} from '../../src/core/memory/checkpoint.ts';

function text(): fc.Arbitrary<string> {
    return fc
        .string({ minLength: 1 })
        .map((value) => value.trim())
        .filter((value) => value !== '');
}

function checkpointInput(): fc.Arbitrary<{
    goal: string;
    constraints: string[];
    state: string;
    facts: string[];
    next: string;
}> {
    const line = text();

    return fc.record({
        goal: line,
        constraints: fc.array(line),
        state: line,
        facts: fc.array(line),
        next: line,
    });
}

describe('readCheckpoint', { tags: ['core', 'property'] }, () => {
    test.prop([checkpointInput()])('keeps every field', (input) => {
        expect(readCheckpoint(input)).toEqual(input);
    });

    const broken = fc.record({
        input: checkpointInput(),
        field: fc.constantFrom('goal', 'state', 'next'),
        value: fc.constantFrom('', '  \n', 7, null),
    });

    test.prop([broken])(
        'refuses one whose goal, state or next holds no text',
        ({ input, field, value }) => {
            expect(readCheckpoint({ ...input, [field]: value })).toBeNull();
        },
    );
});

describe('renderCheckpoint', { tags: ['core', 'unit'] }, () => {
    const checkpoint = {
        goal: 'Fix the login test',
        constraints: ['Leave the API alone (user)', 'No new packages (user)'],
        state: 'Cause found',
        facts: ['Mocking the clock failed', 'TS2345 in auth.ts'],
        next: 'Patch auth.ts:42',
    };

    test('puts the constraints under the goal and the next step last', () => {
        expect(renderCheckpoint(checkpoint)).toBe(
            [
                'Goal: Fix the login test',
                '',
                'The user asked you to stick to this:',
                '- Leave the API alone (user)',
                '- No new packages (user)',
                '',
                'State: Cause found',
                '',
                'Facts:',
                '- Mocking the clock failed',
                '- TS2345 in auth.ts',
                '',
                'Next: Patch auth.ts:42',
            ].join('\n'),
        );
    });

    test('leaves out empty lists', () => {
        const bare = { ...checkpoint, constraints: [], facts: [] };

        expect(renderCheckpoint(bare)).toBe(
            'Goal: Fix the login test\n\nState: Cause found\n\nNext: Patch auth.ts:42',
        );
    });

    test('has no lasting parts without constraints and facts', () => {
        const bare = { ...checkpoint, constraints: [], facts: [] };

        expect(renderLastingParts(bare)).toBe('');
    });

    test('stays saved, but no longer current, once work goes on', () => {
        const saved = { checkpoint, isCurrent: true };

        expect(outdate(saved)).toEqual({ checkpoint, isCurrent: false });
        expect(outdate(null)).toBeNull();
    });
});
