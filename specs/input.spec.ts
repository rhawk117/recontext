import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import {
    readContent,
    readFields,
    readText,
    readTexts,
    readWholeNumber,
} from '../src/core/input.ts';

describe('input', { tags: ['core', 'property'] }, () => {
    test.prop([fc.string()])(
        'reads text trimmed, and blanks as none',
        (text) => {
            const trimmed = text.trim();

            expect(readText(text)).toBe(trimmed === '' ? null : trimmed);
        },
    );

    test.prop([fc.anything()])('takes any value without failing', (value) => {
        expect(readFields(value)).toBeTypeOf('object');
        expect(readTexts(value)).toBeInstanceOf(Array);
    });

    test.prop([fc.double()])('reads only whole numbers', (value) => {
        const expected = Number.isSafeInteger(value) ? value : null;

        expect(readWholeNumber(value)).toBe(expected);
    });
});

describe('input', { tags: ['core', 'unit'] }, () => {
    test('has no fields for what is not an object', () => {
        expect([readFields('ab'), readFields(null)]).toEqual([{}, {}]);
    });

    test('reads no text from other values', () => {
        expect([readText(7), readText(null)]).toEqual([null, null]);
    });

    test('drops what is not text from a list', () => {
        expect(readTexts([' a ', 1, '', 'b'])).toEqual(['a', 'b']);
    });

    test('reads anything but a list as empty', () => {
        expect(readTexts('src/a.ts')).toEqual([]);
    });

    test('reads no number from text', () => {
        expect(readWholeNumber('5')).toBeNull();
    });

    test('joins the text of nested blocks and skips the rest', () => {
        const nested = [{ type: 'tool_result', content: [{ text: 'b' }] }];

        expect([
            readContent('a'),
            readContent([{ text: 'a' }, ...nested]),
            readContent([{ type: 'image' }]),
            readContent(null),
        ]).toEqual(['a', 'a\nb', '', '']);
    });
});
