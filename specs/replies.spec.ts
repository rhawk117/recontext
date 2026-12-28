import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import { readDialogReply, readRefusal } from '../src/core/replies.ts';

const REFUSED =
    "The user doesn't want to proceed with this tool use. The tool use was rejected. To tell you how to proceed, the user said:\n";

describe('readDialogReply', { tags: ['core', 'unit'] }, () => {
    test('keeps every answer with its question, and any note', () => {
        const answers = { 'Which store?': 'Redis', 'Which tests?': 'Unit' };
        const annotations = { 'Which tests?': { notes: 'skip the slow ones' } };

        expect(readDialogReply({ answers, annotations })).toBe(
            'You asked: Which store?\nAnswer: Redis\nYou asked: Which tests?\nAnswer: Unit. Note: skip the slow ones',
        );
    });

    test('leaves out questions nobody answered', () => {
        const answers = { a: 'Yes', b: '[No preference]', c: 'x', d: '' };
        const annotations = { c: { unanswered: 'skipped' } };

        expect(readDialogReply({ answers, annotations })).toBe(
            'You asked: a\nAnswer: Yes',
        );
    });

    test('keeps the note on a question without a pick', () => {
        const answers = { a: '[No preference]' };
        const annotations = { a: { notes: 'you decide' } };

        expect(readDialogReply({ answers, annotations })).toBe(
            'You asked: a\nAnswer: you decide',
        );
    });

    test('keeps a typed reply', () => {
        expect(readDialogReply({ answers: {}, response: ' neither ' })).toBe(
            'neither',
        );
    });

    test('ignores answers that are not a record', () => {
        expect(readDialogReply({ answers: 'Yes' })).toBe('');
    });

    test('ignores a dialog that timed out', () => {
        const answers = { a: 'Yes' };

        expect(readDialogReply({ answers, afkTimeoutMs: 60_000 })).toBe('');
    });
});

describe('readDialogReply', { tags: ['core', 'property'] }, () => {
    test.prop([fc.anything()])('takes any value without failing', (value) => {
        expect(readDialogReply(value)).toBeTypeOf('string');
    });
});

describe('readRefusal', { tags: ['core', 'unit'] }, () => {
    const cases = [
        {
            name: 'a refusal with a reason',
            text: `${REFUSED}use pnpm `,
            reply: 'Refused your Bash call: use pnpm',
        },
        { name: 'a refusal without one', text: REFUSED, reply: '' },
        {
            name: 'an ordinary error',
            text: 'npm error code E404: no such package',
            reply: '',
        },
    ];

    test.each(cases)('reads $name', ({ text, reply }) => {
        expect(readRefusal('Bash', text)).toBe(reply);
    });
});
