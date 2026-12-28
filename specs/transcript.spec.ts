import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import { trimTranscript } from '../src/core/transcript.ts';
import type { Message, ToolResult } from '../src/core/transcript.ts';
import { calls, transcriptOf } from './support/arbitraries.ts';
import type { Call } from './support/arbitraries.ts';

const SHORTEST_CLEARED = 1000;

const keepRecent = fc.integer({ min: 1, max: 12 });

function resultsOf(messages: readonly Message[]): readonly ToolResult[] {
    return messages.flatMap((message) => message.toolResults ?? []);
}

function isCleared(result: ToolResult): boolean {
    return result.text.startsWith('[Read result cleared');
}

function tokensOf(made: readonly Call[]): number {
    return made.reduce(
        (total, { length }) => total + Math.round(length / 4),
        0,
    );
}

describe('trimTranscript', { tags: ['core', 'property'] }, () => {
    test.prop([calls(), keepRecent])(
        'clears exactly the old, long, successful results not asked to be kept',
        (made, recent) => {
            const { messages } = trimTranscript(transcriptOf(made), {
                keepRecent: recent,
                keep: ['src/a'],
            });
            const expected = made.map(
                ({ path, length, isError }, index) =>
                    index < made.length - recent &&
                    length >= SHORTEST_CLEARED &&
                    !isError &&
                    path !== 'src/a.ts',
            );
            const cleared = resultsOf(messages).map((result) =>
                isCleared(result),
            );

            expect(cleared).toEqual(expected);
        },
    );

    test.prop([calls(), keepRecent])(
        'counts what it cleared and hands every other message back as it was',
        (made, recent) => {
            const before = transcriptOf(made);
            const trim = trimTranscript(before, {
                keepRecent: recent,
                keep: [],
            });
            const results = resultsOf(trim.messages);
            const cleared = made.filter((_, index) => {
                const result = results[index];

                return result != null && isCleared(result);
            });
            const changed = trim.messages.filter(
                (message, index) => message !== before[index],
            );

            expect({
                results: trim.results,
                tokens: trim.tokens,
                changed: changed.length,
                length: trim.messages.length,
            }).toEqual({
                results: cleared.length,
                tokens: tokensOf(cleared),
                changed: cleared.length,
                length: before.length,
            });
        },
    );

    test.prop([calls(), keepRecent])(
        'finds nothing more to clear the second time',
        (made, recent) => {
            const options = { keepRecent: recent, keep: [] };
            const first = trimTranscript(transcriptOf(made), options);
            const second = trimTranscript(first.messages, options);

            expect(second).toEqual({
                messages: first.messages,
                results: 0,
                tokens: 0,
            });
        },
    );
});

describe('trimTranscript', { tags: ['core', 'unit'] }, () => {
    test('says what was cleared and how to get it back', () => {
        const call = { path: 'src/b.ts', length: 8000, isError: false };
        const { messages } = trimTranscript(transcriptOf([call, call]), {
            keepRecent: 1,
            keep: [],
        });

        expect(messages[1]).toEqual({
            role: 'user',
            text: '',
            toolUses: [],
            toolResults: [
                {
                    tool_use_id: 'call-0',
                    text: '[Read result cleared to save about 2k tokens. Run it again if you need it.]',
                    isError: false,
                },
            ],
        });
    });

    test('clears one result of a parallel batch and leaves its neighbour', () => {
        const long = { path: 'src/b.ts', length: 1000, isError: false };
        const uses = ['long', 'short'].map((id) => ({
            tool_use_id: id,
            tool: 'Grep',
            input: {},
        }));
        const batch: readonly Message[] = [
            { role: 'assistant', text: '', toolUses: uses },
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
                    {
                        tool_use_id: 'short',
                        text: 'y'.repeat(999),
                        isError: false,
                    },
                ],
            },
        ];
        const { messages } = trimTranscript(
            [...batch, ...transcriptOf([long])],
            { keepRecent: 1, keep: [] },
        );

        expect(
            resultsOf(messages).map((result) => result.text.slice(0, 5)),
        ).toEqual(['[Grep', 'yyyyy', 'xxxxx']);
    });

    test('leaves a result alone when its call is not in the transcript', () => {
        const call = { path: 'src/b.ts', length: 8000, isError: false };
        const orphaned = transcriptOf([call, call]).slice(1);

        expect(
            trimTranscript(orphaned, { keepRecent: 1, keep: [] }).results,
        ).toBe(0);
    });
});
