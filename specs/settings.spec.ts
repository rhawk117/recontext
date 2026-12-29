import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import manifest from '../.claude-plugin/plugin.json' with { type: 'json' };
import { DEFAULT_SETTINGS, readSettings } from '../src/core/settings.ts';

function notDays(): fc.Arbitrary<unknown> {
    const tooSmall = fc.integer({ max: -1 });
    const fraction = fc.double({ min: 0, noInteger: true });
    const other = fc.anything().filter((value) => typeof value !== 'number');

    return fc.oneof(tooSmall, fraction, other);
}

describe('readSettings', { tags: ['core', 'property'] }, () => {
    test.prop([fc.nat()], { examples: [[0]] })(
        'keeps days from zero as given',
        (unusedDays) => {
            expect(readSettings({ unusedDays })).toEqual({ unusedDays });
        },
    );

    test.prop([notDays()], { examples: [[-1], ['30'], [Infinity]] })(
        'takes the default for what is not a number of days',
        (unusedDays) => {
            expect(readSettings({ unusedDays })).toEqual(DEFAULT_SETTINGS);
        },
    );
});

describe('settings', { tags: ['core', 'unit'] }, () => {
    test('has the defaults the manifest declares', () => {
        const declared = Object.entries(manifest.userConfig).map(
            ([name, option]) => [name, option.default],
        );

        expect(Object.entries(DEFAULT_SETTINGS)).toEqual(declared);
    });
});
