import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import manifest from '../.claude-plugin/plugin.json' with { type: 'json' };
import { DEFAULT_SETTINGS, readSettings } from '../src/core/settings.ts';

function validMinimum(): fc.Arbitrary<number> {
    return fc.integer({ min: 1, max: Number.MAX_SAFE_INTEGER });
}

function invalidMinimum(): fc.Arbitrary<unknown> {
    const tooSmall = fc.integer({ max: 0 });
    const fraction = fc.double({ min: 1, noInteger: true });
    const numericText = validMinimum().map((value) => String(value));
    const other = fc.anything().filter((value) => typeof value !== 'number');

    return fc.oneof(tooSmall, fraction, numericText, other);
}

describe('readSettings', { tags: ['core', 'property'] }, () => {
    test.prop([validMinimum()], { examples: [[1]] })(
        'keeps a whole minimum of at least one',
        (minimumCalls) => {
            expect(readSettings({ minimumCalls })).toEqual({ minimumCalls });
        },
    );

    test.prop([invalidMinimum()], { examples: [[0], ['5'], [Infinity]] })(
        'falls back to the default for any other value',
        (minimumCalls) => {
            expect(readSettings({ minimumCalls })).toEqual(DEFAULT_SETTINGS);
        },
    );
});

describe('DEFAULT_SETTINGS', { tags: ['core', 'unit'] }, () => {
    test('matches the defaults the manifest declares', () => {
        const { minimumCalls } = manifest.userConfig;

        expect(DEFAULT_SETTINGS).toEqual({
            minimumCalls: minimumCalls.default,
        });
    });
});
