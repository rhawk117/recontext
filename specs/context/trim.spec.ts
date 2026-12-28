import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import type { Message } from '../../src/core/context/transcript.ts';
import {
    applyTrim,
    countTokens,
    planTrim,
} from '../../src/core/context/trim.ts';
import { calls, transcriptOf } from '../support/arbitraries.ts';

const PLACEHOLDER = '[Read result cleared. Run it again if you need it.]';

const keepRecent = fc.integer({ min: 1, max: 12 });

function textsOf(messages: readonly Message[]): readonly string[] {
    return messages
        .flatMap((message) => message.toolResults ?? [])
        .map((result) => result.text);
}

describe('trim', { tags: ['core', 'property'] }, () => {
    test.prop([calls(), keepRecent])(
        'clears exactly the old, successful results not asked to be kept',
        (made, recent) => {
            const messages = transcriptOf(made);
            const options = { keepRecent: recent, keep: ['src/a'] };
            const trimmed = applyTrim(messages, planTrim(messages, options));
            const expected = made.map(
                ({ path, length, isError }, index) =>
                    index < made.length - recent &&
                    length > PLACEHOLDER.length &&
                    !isError &&
                    path !== 'src/a.ts',
            );
            const isCleared = textsOf(trimmed).map(
                (text) => text === PLACEHOLDER,
            );

            expect(isCleared).toEqual(expected);
        },
    );

    test.prop([calls(), keepRecent])(
        'hands every message it does not clear back as it was',
        (made, recent) => {
            const messages = transcriptOf(made);
            const plan = planTrim(messages, { keepRecent: recent, keep: [] });
            const trimmed = applyTrim(messages, plan);
            const changed = trimmed.filter(
                (message, index) => message !== messages[index],
            );

            expect([trimmed.length, changed.length]).toEqual([
                messages.length,
                plan.length,
            ]);
        },
    );

    test.prop([calls(), keepRecent])(
        'finds nothing more to clear the second time',
        (made, recent) => {
            const options = { keepRecent: recent, keep: [] };
            const messages = transcriptOf(made);
            const trimmed = applyTrim(messages, planTrim(messages, options));

            expect(planTrim(trimmed, options)).toEqual([]);
        },
    );
});

describe('trim', { tags: ['core', 'unit'] }, () => {
    const long = { path: 'src/b.ts', length: 8000, isError: false };

    test('says what was cleared and how to get it back', () => {
        const messages = transcriptOf([long, long]);
        const plan = planTrim(messages, { keepRecent: 1, keep: [] });

        expect(applyTrim(messages, plan)[1]).toEqual({
            role: 'user',
            text: '',
            toolUses: [],
            toolResults: [
                { tool_use_id: 'call-0', text: PLACEHOLDER, isError: false },
            ],
        });
    });

    test('estimates a token for every four characters', () => {
        const messages = transcriptOf([long, long, long]);
        const plan = planTrim(messages, { keepRecent: 1, keep: [] });

        expect(plan.map(({ tokens }) => tokens)).toEqual([2000, 2000]);
        expect(countTokens(plan)).toBe(4000);
    });

    test('clears one result of a parallel batch and leaves its neighbour', () => {
        const toolUses = ['long', 'failed'].map((id) => ({
            tool_use_id: id,
            tool: 'Grep',
            input: {},
        }));
        const failed = {
            tool_use_id: 'failed',
            text: 'y'.repeat(1000),
            isError: true,
        };
        const batch: readonly Message[] = [
            { role: 'assistant', text: '', toolUses },
            {
                role: 'user',
                text: '',
                toolUses: [],
                toolResults: [
                    {
                        tool_use_id: 'long',
                        text: 'x'.repeat(1000),
                        isError: false,
                    },
                    failed,
                ],
            },
        ];
        const messages = [...batch, ...transcriptOf([long])];
        const plan = planTrim(messages, { keepRecent: 1, keep: [] });
        const [, answer] = applyTrim(messages, plan);

        expect(plan.map(({ call }) => call.tool_use_id)).toEqual(['long']);
        expect(answer?.toolResults?.[1]).toBe(failed);
    });

    test('leaves a result alone when its call is not in the transcript', () => {
        const orphaned = transcriptOf([long, long]).slice(1);

        expect(planTrim(orphaned, { keepRecent: 1, keep: [] })).toEqual([]);
    });
});
