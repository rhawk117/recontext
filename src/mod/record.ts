import type {
    EngineInterface,
    PromptSubmitInput,
    ToolCallInput,
    ToolCallResult,
} from 'claude-code';

import { fingerprint } from '../core/ledger';
import { readDialogReply, readRefusal } from '../core/replies';
import { isFromUser } from '../core/words';
import { addToLedger } from './ledger';
import { outdateCheckpoint, recordWords, takeCleared } from './state';

const OWN_TOOLS = 'mcp__recontext__';

async function record($: EngineInterface, text: string): Promise<void> {
    if (text !== '') {
        await recordWords($, { at: await $.clock.now(), text });
    }
}

function readTyped({ command }: PromptSubmitInput, text: string): string {
    if (command == null) {
        return text;
    }

    return command.args.trim() === ''
        ? ''
        : `/${command.name} ${command.args.trim()}`;
}

export async function recordPrompt(
    $: EngineInterface,
    prompt: PromptSubmitInput,
    text: string,
): Promise<void> {
    if (prompt.isMeta !== true && isFromUser(prompt.origin.kind)) {
        await record($, readTyped(prompt, text));
    }
}

function readReply(tool: string, answer: ToolCallResult): string {
    if (answer.deny != null) {
        return readRefusal(tool, answer.deny);
    }

    if (answer.isError === true) {
        return readRefusal(tool, answer.text ?? '');
    }

    return tool === 'AskUserQuestion' ? readDialogReply(answer.result) : '';
}

export async function recordCall(
    $: EngineInterface,
    call: ToolCallInput,
    answer: ToolCallResult,
): Promise<void> {
    if (call.tool.startsWith(OWN_TOOLS)) {
        return;
    }

    await outdateCheckpoint($);
    await record($, readReply(call.tool, answer));

    const isRead = answer.isReadOnly === true;
    const made = fingerprint({ tool: call.tool, input: { ...call } });

    if (isRead && (await takeCleared($, made))) {
        await addToLedger($, { fetchedAgain: 1 });
    }
}
