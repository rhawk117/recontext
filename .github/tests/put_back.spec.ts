import { join } from 'node:path';

import { afterEach, describe, expect, test } from 'vitest';

import hookSettings from '../../hooks/put_back.json' with { type: 'json' };
import type { LoggedMessage } from '../../src/core/memory/message_log.ts';
import { renderRecap } from '../../src/core/memory/recap.ts';
import { extendInstructions } from '../../src/core/memory/summary.ts';
import {
    createWorkspace,
    REPOSITORY_ROOT,
    runScript,
} from './support/script_harness.ts';
import type { ScriptResult, Workspace } from './support/script_harness.ts';

const SCRIPT = 'scripts/put_back.sh';
const TRANSCRIPTS = join(REPOSITORY_ROOT, '.github/tests/transcripts');
const LIMIT = 10_000;
const MIDDLE_LEFT_OUT = '\n[The middle of this message is left out]\n';
const SENT = '2026-12-28T09:00:00.000Z';

const workspaces: Workspace[] = [];

afterEach(() => {
    for (const workspace of workspaces.splice(0)) {
        workspace.remove();
    }
});

function putBack(transcript: string, agentId: string | null): ScriptResult {
    const agent = agentId === null ? {} : { agent_id: agentId };
    const stdin = JSON.stringify({ transcript_path: transcript, ...agent });

    return runScript({
        script: SCRIPT,
        env: new Map(),
        stdin,
        binDirectory: null,
    });
}

function putBackSaved(name: string, agentId: string | null): ScriptResult {
    return putBack(join(TRANSCRIPTS, `${name}.jsonl`), agentId);
}

function putBackTyped(texts: readonly string[]): string {
    const workspace = createWorkspace('put-back-');
    const rows = texts.map((content, index) =>
        JSON.stringify({
            type: 'user',
            uuid: `message-${index}`,
            timestamp: SENT,
            origin: { kind: 'human' },
            message: { role: 'user', content },
        }),
    );

    workspaces.push(workspace);

    const transcript = workspace.write('session.jsonl', rows.join('\n'));

    return putBack(transcript, null).stdout;
}

function recapOf(
    messages: readonly LoggedMessage[],
    droppedCount: number,
): string {
    const recap = renderRecap({
        checkpoint: null,
        lost: { messages, droppedCount },
    });

    return `${recap}\n`;
}

function recapOfTyped(texts: readonly string[], droppedCount: number): string {
    const sentAt = Date.parse(SENT);

    return recapOf(
        texts.map((text) => ({ sentAt, text })),
        droppedCount,
    );
}

function at(time: string, text: string): LoggedMessage {
    return { sentAt: Date.parse(`2026-12-28T${time}:00.000Z`), text };
}

describe('put_back.json', { tags: ['scripts', 'unit'] }, () => {
    test('asks the summary to keep what the mod asked for', () => {
        const hooks = hookSettings.hooks.PreCompact.flatMap(
            (matcher) => matcher.hooks,
        );

        expect(hooks).toEqual([
            { type: 'command', command: `echo '${extendInstructions(null)}'` },
        ]);
    });

    test('puts the words back after compactions only', () => {
        const command = `"\${CLAUDE_PLUGIN_ROOT}/${SCRIPT}"`;

        expect(hookSettings.hooks.SessionStart).toEqual([
            { matcher: 'compact', hooks: [{ type: 'command', command }] },
        ]);
    });
});

describe('put_back.sh', { tags: ['scripts', 'unit'] }, () => {
    const cases = [
        {
            name: 'typed messages, also those sent while Claude worked',
            transcript: 'typed',
            agentId: null,
            messages: [
                at('09:01', 'Write the price list. Prices in cents, please.'),
                at('09:05', 'And sort it by name.'),
                at('09:06', 'It should look like this.'),
                at('09:07', 'Now the tests.'),
            ],
        },
        {
            name: 'slash commands with their text and without their XML',
            transcript: 'commands',
            agentId: null,
            messages: [
                at('09:08', '/shop:check only the new\nones'),
                at('09:10', '/shop:check sent with claude -p'),
                at('09:11', '/compact keep the prices'),
            ],
        },
        {
            name: 'answers from question dialogs, with their notes',
            transcript: 'dialogs',
            agentId: null,
            messages: [
                at(
                    '09:16',
                    'You asked: Which currency?\nAnswer: Euro\n\nYou asked: Which color?\nAnswer: Red. Note: dark red',
                ),
                at('09:20', 'You asked: Which days?\nAnswer: Monday, Friday'),
                at('09:52', 'Neither, ask Mira first.'),
            ],
        },
        {
            name: 'reasons for refused tool calls',
            transcript: 'refusals',
            agentId: null,
            messages: [at('09:22', 'Refused your Bash call: use uv, not pip')],
        },
        {
            name: 'only the messages that a rewind left in place',
            transcript: 'rewound',
            agentId: null,
            messages: [
                at('09:27', 'Draw the label.'),
                at('09:33', 'Green.'),
                at('09:35', 'Print it.'),
            ],
        },
        {
            name: 'nothing that the user did not write',
            transcript: 'other_senders',
            agentId: null,
            messages: [at('09:36', 'Count the boxes.')],
        },
        {
            name: 'the task of a subagent and what it was told later',
            transcript: 'typed',
            agentId: 'a1b2c3',
            messages: [
                at(
                    '09:43',
                    'Check every invoice in invoices/. Do not open archive/.',
                ),
                at('09:47', 'Skip the ones from May.'),
                at('09:49', 'Now write the report.'),
            ],
        },
    ];

    test.each(cases)(
        'puts back $name',
        ({ transcript, agentId, messages }) => {
            expect(putBackSaved(transcript, agentId)).toEqual({
                exitCode: 0,
                stdout: recapOf(messages, 0),
                stderr: '',
            });
        },
    );
});

describe('put_back.sh near the limit', { tags: ['scripts', 'unit'] }, () => {
    const short = 'Prices in cents.';

    test('leaves messages whole while they fit', () => {
        const texts = ['a'.repeat(6500), 'b'.repeat(2500), short];

        expect(putBackTyped(texts)).toBe(recapOfTyped(texts, 0));
    });

    test('cuts the middle of the oldest message first', () => {
        const newer = ['b'.repeat(8000), short];
        const oldest = `Start.${'-'.repeat(5000)}End.`;
        const output = putBackTyped([oldest, ...newer]);
        const cut = output.replaceAll(/-+\n\[.*\]\n-+/gu, MIDDLE_LEFT_OUT);

        expect(cut).toBe(
            recapOfTyped([`Start.${MIDDLE_LEFT_OUT}End.`, ...newer], 0),
        );
    });

    test('leaves out the oldest messages when cutting is not enough', () => {
        const count = 40;
        const texts = Array.from(
            { length: count },
            (_, index) => `${index} ${'x'.repeat(900)}`,
        );
        const kept = texts.slice(-10);

        expect(putBackTyped(texts)).toBe(
            recapOfTyped(kept, count - kept.length),
        );
    });

    const long = [
        { name: 'one long message', texts: ['a'.repeat(50_000)] },
        {
            name: 'long messages',
            texts: ['a'.repeat(20_000), 'b'.repeat(20_000), short],
        },
        { name: 'many messages', texts: Array.from('x'.repeat(400)) },
    ];

    test.each(long)('uses most of the room and no more for $name', (sample) => {
        const { length } = putBackTyped(sample.texts);

        expect({
            fits: length <= LIMIT,
            isUsed: length > LIMIT * 0.9,
        }).toEqual({ fits: true, isUsed: true });
    });

    test('counts an emoji as the two characters Claude Code counts', () => {
        const { length } = putBackTyped(['😀'.repeat(4900), short]);

        expect(length).toBeLessThanOrEqual(LIMIT);
    });
});
