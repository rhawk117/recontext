import type { EngineInterface, PromptSubmitInput } from 'claude-code';

import { readText } from '../core/input';
import {
    readCommand,
    readDialogReply,
    readRefusal,
} from '../core/memory/user_input';
import { logUserMessage } from './memory';

export interface ToolError {
    readonly tool: string;
    readonly text: string;
}

export function startsTurn({ command, turnId }: PromptSubmitInput): boolean {
    return command == null && turnId == null;
}

export async function recordPrompt(
    $: EngineInterface,
    { command }: PromptSubmitInput,
    entered: string,
): Promise<void> {
    const text = command == null ? readText(entered) : readCommand(command);

    if (text !== null) {
        await logUserMessage($, text);
    }
}

export async function recordDialog(
    $: EngineInterface,
    result: unknown,
): Promise<void> {
    const reply = readDialogReply(result);

    if (reply !== null) {
        await logUserMessage($, reply);
    }
}

export async function recordRefusal(
    $: EngineInterface,
    { tool, text }: ToolError,
): Promise<void> {
    const refusal = readRefusal(tool, text);

    if (refusal !== null) {
        await logUserMessage($, refusal);
    }
}
