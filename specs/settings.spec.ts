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
                noticePercent: chosen.trimPercent,
                trimPercent: chosen.noticePercent,
            };
            const lowTie = { ...chosen, noticePercent: chosen.trimPercent };
            const highTie = { ...chosen, compactPercent: chosen.trimPercent };
            const expected = {
                ...DEFAULT_SETTINGS,
                keepRecent: chosen.keepRecent,
            };

            expect([
                readSettings(swapped),
                readSettings(lowTie),
                readSettings(highTie),
            ]).toEqual([expected, expected, expected]);
        },
    );

    test.prop([notACount()], { examples: [[0], ['5'], [Infinity]] })(
        'replaces a value that is not a count with its default',
        (value) => {
            const options = {
                noticePercent: value,
                trimPercent: value,
                compactPercent: value,
                keepRecent: value,
            };

            expect(readSettings(options)).toEqual(DEFAULT_SETTINGS);
        },
    );
});

describe('readSettings', { tags: ['core', 'unit'] }, () => {
    test('accepts one as the smallest count', () => {
        const smallest = {
            noticePercent: 1,
            trimPercent: 2,
            compactPercent: 99,
            keepRecent: 1,
        };

        expect(readSettings({ ...smallest })).toEqual(smallest);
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
