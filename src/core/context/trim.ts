import type { Message, ToolCall, ToolResult } from './transcript';

export interface TrimOptions {
    readonly keepRecent: number;
    readonly keep: readonly string[];
}

export interface ClearableResult {
    readonly call: ToolCall;
    readonly tokens: number;
}

export type TrimPlan = readonly ClearableResult[];

const CHARACTERS_PER_TOKEN = 4;

function estimateTokens(text: string): number {
    return Math.round(text.length / CHARACTERS_PER_TOKEN);
}

function describeCleared(call: ToolCall): string {
    return `[${call.tool} result cleared. Run it again if you need it.]`;
}

function findOldResults(
    messages: readonly Message[],
    keepRecent: number,
): readonly ToolResult[] {
    const answers = messages
        .map((message) => message.toolResults ?? [])
        .filter((results) => results.length > 0);

    return answers.slice(0, -keepRecent).flat();
}

function mentions(call: ToolCall, wanted: string): boolean {
    return Object.values(call.input).some(
        (value) => typeof value === 'string' && value.includes(wanted),
    );
}

function isClearable(result: ToolResult, call: ToolCall): boolean {
    return !result.isError && result.text.length > describeCleared(call).length;
}

export function planTrim(
    messages: readonly Message[],
    { keepRecent, keep }: TrimOptions,
): TrimPlan {
    const calls = messages.flatMap((message) => message.toolUses);
    const callsById = new Map(calls.map((call) => [call.tool_use_id, call]));

    return findOldResults(messages, keepRecent).flatMap((result) => {
        const call = callsById.get(result.tool_use_id);

        if (call == null || !isClearable(result, call)) {
            return [];
        }

        if (keep.some((wanted) => mentions(call, wanted))) {
            return [];
        }

        return [{ call, tokens: estimateTokens(result.text) }];
    });
}

export function countTokens(plan: TrimPlan): number {
    return plan.reduce((total, { tokens }) => total + tokens, 0);
}

type Placeholders = ReadonlyMap<string, string>;

function clearResult(
    result: ToolResult,
    placeholders: Placeholders,
): ToolResult {
    const text = placeholders.get(result.tool_use_id);

    if (text == null) {
        return result;
    }

    return { tool_use_id: result.tool_use_id, text, isError: false };
}

function clearMessage(message: Message, placeholders: Placeholders): Message {
    const { role, text, toolUses, toolResults = [] } = message;

    if (!toolResults.some(({ tool_use_id: id }) => placeholders.has(id))) {
        return message;
    }

    return {
        role,
        text,
        toolUses,
        toolResults: toolResults.map((one) => clearResult(one, placeholders)),
    };
}

export function applyTrim(
    messages: readonly Message[],
    plan: TrimPlan,
): readonly Message[] {
    const placeholders = new Map(
        plan.map(({ call }) => [call.tool_use_id, describeCleared(call)]),
    );

    return messages.map((message) => clearMessage(message, placeholders));
}
