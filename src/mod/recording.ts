import type {
    EngineInterface,
    PromptSubmitInput,
    ToolCallInput,
    ToolCallResult,
    TurnStartInput,
} from 'claude-code';

import { readText } from '../core/input';
import {
    isFromUser,
    readCommand,
    readDialogReply,
    readRefusal,
} from '../core/memory/user_input';
import { isOwnTool } from '../core/tool_names';
import { buildCallKey } from '../core/usage/call_key';
import { refreshCompactionPoint } from './context';
import { countRefetch } from './counts';
import { logAgentTask, logUserMessage, outdateCheckpoint } from './memory';

const QUESTION_TOOL = 'AskUserQuestion';

export function isUserPrompt({ origin, isMeta }: PromptSubmitInput): boolean {
    return isMeta !== true && isFromUser(origin.kind);
}

export function startsTurn({ command, turnId }: PromptSubmitInput): boolean {
    return command == null && turnId == null;
}

export async function recordTurnStart(
    $: EngineInterface,
    { agentId, text }: TurnStartInput,
): Promise<void> {
    if (agentId == null) {
        await refreshCompactionPoint($);

        return;
    }

    const task = readText(text);

    if (task !== null) {
        await logAgentTask($, agentId, task);
    }
}

export async function recordPrompt(
    $: EngineInterface,
    prompt: PromptSubmitInput,
    entered: string,
): Promise<void> {
    const { command } = prompt;
    const text = command == null ? readText(entered) : readCommand(command);

    if (text !== null) {
        await logUserMessage($, text);
    }
}

function readReply(tool: string, answer: ToolCallResult): string | null {
    if (answer.deny != null) {
        return readRefusal(tool, answer.deny);
    }

    if (answer.isError === true) {
        return readRefusal(tool, answer.text ?? '');
    }

    if (tool === QUESTION_TOOL) {
        return readDialogReply(answer.result);
    }

    return null;
}

export async function recordCall(
    $: EngineInterface,
    call: ToolCallInput,
    answer: ToolCallResult,
): Promise<void> {
    if (isOwnTool(call.tool)) {
        return;
    }

    const reply = readReply(call.tool, answer);

    await outdateCheckpoint($);

    if (reply !== null) {
        await logUserMessage($, reply);
    }

    if (answer.isReadOnly === true) {
        await countRefetch($, buildCallKey(call.tool, { ...call }));
    }
}
