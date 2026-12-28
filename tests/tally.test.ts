import { describe, expect, test } from 'claude-code/testing';
import type { On } from 'claude-code';

const FINISHED_TURN = {
    turnId: 'turn-1',
    reason: 'answer',
    answer: '',
    durationMs: 0,
    isAborted: false,
} as const;

function collectToasts(on: On): readonly string[] {
    const toasts: string[] = [];

    on('tool.call', () => ({ result: 'ok' }));
    on('turn.complete', () => ({ text: '' }));
    on('ui.toast', (_api, e) => {
        toasts.push(e.text);

        return { value: undefined };
    });

    return toasts;
}

describe('tally', () => {
    test(
        'announces the tools a turn used',
        { options: { minimumCalls: 2 } },
        async ($, on) => {
            const toasts = collectToasts(on);

            await $.tool.call({ tool: 'Bash', command: 'ls' });
            await $.tool.call({ tool: 'Read', file_path: 'README.md' });
            await $.tool.call({ tool: 'Read', file_path: 'LICENSE' });
            await $.turn.complete(FINISHED_TURN);

            expect(toasts).toEqual(['3 tool calls: Read 2, Bash 1']);
        },
    );

    test(
        'starts each turn from zero',
        { options: { minimumCalls: 2 } },
        async ($, on) => {
            const toasts = collectToasts(on);

            await $.tool.call({ tool: 'Bash', command: 'ls' });
            await $.turn.complete(FINISHED_TURN);
            await $.tool.call({ tool: 'Bash', command: 'ls' });
            await $.turn.complete(FINISHED_TURN);

            expect(toasts).toEqual([]);
        },
    );

    test('passes the tool result through unchanged', async ($, on) => {
        collectToasts(on);

        const answer = await $.tool.call({ tool: 'Bash', command: 'ls' });

        expect(answer).toEqual({ result: 'ok' });
    });
});
