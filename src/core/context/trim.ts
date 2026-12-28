import type { Message, ToolCall, ToolResult } from './transcript';

export interface TrimOptions {
    readonly keepRecent: number;
    readonly keep: readonly string[];
}

export interface ClearableResult {
    readonly call: ToolCall;
    readonly result: ToolResult;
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

function isClearable(
    { call, result }: ClearableResult,
    keep: readonly string[],
): boolean {
    return (
        !result.isError &&
        result.text.length > describeCleared(call).length &&
        !keep.some((wanted) => mentions(call, wanted))
    );
}

function indexCalls(
    messages: readonly Message[],
): ReadonlyMap<string, ToolCall> {
    const calls = new Map<string, ToolCall>();

    for (const { toolUses } of messages) {
        for (const call of toolUses) {
            calls.set(call.tool_use_id, call);
        }
    }

    return calls;
}

export function planTrim(
    messages: readonly Message[],
    { keepRecent, keep }: TrimOptions,
): TrimPlan {
    const calls = indexCalls(messages);
    const plan: ClearableResult[] = [];

    for (const result of findOldResults(messages, keepRecent)) {
        const call = calls.get(result.tool_use_id);

        if (call != null && isClearable({ call, result }, keep)) {
            plan.push({ call, result });
        }
    }

    return plan;
}

export function countTokens(plan: TrimPlan): number {
    return plan.reduce(
        (total, { result }) => total + estimateTokens(result.text),
        0,
    );
}

type Placeholders = ReadonlyMap<ToolResult, string>;

function clearResult(
    result: ToolResult,
    placeholders: Placeholders,
): ToolResult {
    const text = placeholders.get(result);

    if (text == null) {
        return result;
    }

    return { tool_use_id: result.tool_use_id, text, isError: false };
}

function clearMessage(message: Message, placeholders: Placeholders): Message {
    const { role, text, toolUses, toolResults = [] } = message;

    if (!toolResults.some((result) => placeholders.has(result))) {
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
        plan.map(({ call, result }) => [result, describeCleared(call)]),
    );

    return messages.map((message) => clearMessage(message, placeholders));
}
