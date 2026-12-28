import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import {
    readCheckpoint,
    readTexts,
    renderCheckpoint,
} from '../src/core/checkpoint.ts';

function text(): fc.Arbitrary<string> {
    return fc
        .string({ minLength: 1 })
        .map((value) => value.trim())
        .filter((value) => value !== '');
}

function checkpointInput(): fc.Arbitrary<{
    goal: string;
    state: string;
    next: string;
    keep: string[];
}> {
    const line = text();

    return fc.record({
        goal: line,
        state: line,
        next: line,
        keep: fc.array(line),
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

describe('readTexts', { tags: ['core', 'unit'] }, () => {
    test('drops what is not text and trims the rest', () => {
        expect(readTexts([' a ', 1, '', 'b'])).toEqual(['a', 'b']);
    });

    test('reads anything but a list as empty', () => {
        expect(readTexts('src/a.ts')).toEqual([]);
    });
});

describe('renderCheckpoint', { tags: ['core', 'unit'] }, () => {
    const checkpoint = {
        goal: 'Fix the login test',
        state: 'Cause found',
        next: 'Patch auth.ts:42',
    };

    test('lists the facts to keep between the state and the next step', () => {
        const keep = ['Mocking the clock failed', 'TS2345 in auth.ts'];

        expect(renderCheckpoint({ ...checkpoint, keep })).toBe(
            [
                'Goal: Fix the login test',
                '',
                'State: Cause found',
                '',
                'Keep in mind:',
                '- Mocking the clock failed',
                '- TS2345 in auth.ts',
                '',
                'Next: Patch auth.ts:42',
            ].join('\n'),
        );
    });

    test('leaves the list out when there is nothing to keep', () => {
        expect(renderCheckpoint({ ...checkpoint, keep: [] })).toBe(
            [
                'Goal: Fix the login test',
                '',
                'State: Cause found',
                '',
                'Next: Patch auth.ts:42',
            ].join('\n'),
        );
    });
});
