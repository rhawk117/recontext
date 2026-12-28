import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import manifest from '../.claude-plugin/plugin.json' with { type: 'json' };
import { DEFAULT_SETTINGS, readSettings } from '../src/core/settings.ts';
import { settings } from './support/arbitraries.ts';

function notACount(): fc.Arbitrary<unknown> {
    const tooSmall = fc.integer({ max: 0 });
    const fraction = fc.double({ min: 1, noInteger: true });
    const other = fc.anything().filter((value) => typeof value !== 'number');

    return fc.oneof(tooSmall, fraction, other);
}

describe('readSettings', { tags: ['core', 'property'] }, () => {
    test.prop([settings()])('keeps rising thresholds as given', (chosen) => {
        expect(readSettings({ ...chosen })).toEqual(chosen);
    });

    test.prop([settings()])(
        'uses the default thresholds when they do not rise',
        (chosen) => {
            const swapped = {
                ...chosen,
                savePercent: chosen.compactPercent,
                compactPercent: chosen.savePercent,
            };
            const tied = { ...chosen, compactPercent: chosen.savePercent };
            const expected = {
                ...DEFAULT_SETTINGS,
                unusedDays: chosen.unusedDays,
            };

            expect([readSettings(swapped), readSettings(tied)]).toEqual([
                expected,
                expected,
            ]);
        },
    );

    test.prop([notACount()], { examples: [[0], ['5'], [Infinity]] })(
        'replaces a value that is not a count with its default',
        (value) => {
            const options = {
                savePercent: value,
                compactPercent: value,
            };

            expect(readSettings(options)).toEqual(DEFAULT_SETTINGS);
        },
    );
});

describe('readSettings', { tags: ['core', 'unit'] }, () => {
    test('accepts one as the smallest count, and no days at all', () => {
        const smallest = {
            savePercent: 1,
            compactPercent: 99,
            unusedDays: 0,
        };

        expect(readSettings({ ...smallest })).toEqual(smallest);
    });

    test('takes the default for days that are not a whole number from zero', () => {
        const refused = [-1, 1.5, '30', null].map(
            (unusedDays) => readSettings({ unusedDays }).unusedDays,
        );

        expect(refused).toEqual([30, 30, 30, 30]);
    });

    test('takes the default for a threshold below one percent', () => {
        const refused = [0, -1].map((savePercent) =>
            readSettings({ savePercent }),
        );

        expect(refused).toEqual([DEFAULT_SETTINGS, DEFAULT_SETTINGS]);
    });

    test('refuses a threshold at the compaction point itself', () => {
        expect(readSettings({ compactPercent: 100 })).toEqual(DEFAULT_SETTINGS);
    });

    test('has the defaults the manifest declares', () => {
        const declared = Object.entries(manifest.userConfig).map(
            ([name, option]) => [name, option.default],
        );

        expect(Object.entries(DEFAULT_SETTINGS)).toEqual(declared);
    });
});
