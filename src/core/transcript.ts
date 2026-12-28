import { formatTokens } from './fill';

export interface ToolUse {
    tool_use_id: string;
    tool: string;
    input: Record<string, unknown>;
}

export interface ToolResult {
    tool_use_id: string;
    text: string;
    isError: boolean;
}

export interface Message {
    role: 'user' | 'assistant';
    text: string;
    toolUses: ToolUse[];
    toolResults?: ToolResult[];
}

export interface TrimOptions {
    readonly keepRecent: number;
    readonly keep: readonly string[];
}

export interface Trim {
    readonly messages: readonly Message[];
    readonly results: number;
    readonly tokens: number;
}

interface ClearRule {
    readonly uses: ReadonlyMap<string, ToolUse>;
    readonly keep: readonly string[];
}

const CHARACTERS_PER_TOKEN = 4;
const SHORTEST_CLEARED = 1000;

function estimateTokens(text: string): number {
    return Math.round(text.length / CHARACTERS_PER_TOKEN);
}

function mentions(use: ToolUse, wanted: string): boolean {
    return Object.values(use.input).some(
        (value) => typeof value === 'string' && value.includes(wanted),
    );
}

function findClearableTool(result: ToolResult, rule: ClearRule): string | null {
    const use = rule.uses.get(result.tool_use_id) ?? null;
    const isShort = result.text.length < SHORTEST_CLEARED;

    if (use === null || isShort || result.isError) {
        return null;
    }

    return rule.keep.some((wanted) => mentions(use, wanted)) ? null : use.tool;
}

function clearResult(result: ToolResult, rule: ClearRule): ToolResult {
    const tool = findClearableTool(result, rule);

    if (tool === null) {
        return result;
    }

    const tokens = estimateTokens(result.text);
    const size = formatTokens(tokens);

    return {
        tool_use_id: result.tool_use_id,
        text: `[${tool} result cleared to save about ${size} tokens. Run it again if you need it.]`,
        isError: false,
    };
}

function resultsOf(message: Message): readonly ToolResult[] {
    return message.toolResults ?? [];
}

function clearMessage(message: Message, rule: ClearRule): Message {
    const before = resultsOf(message);
    const after = before.map((result) => clearResult(result, rule));

    if (after.every((result, index) => result === before[index])) {
        return message;
    }

    return {
        role: message.role,
        text: message.text,
        toolUses: message.toolUses,
        toolResults: after,
    };
}

function findOldAnswers(
    messages: readonly Message[],
    keepRecent: number,
): ReadonlySet<Message> {
    const answers = messages.filter((message) => resultsOf(message).length > 0);
    const old = answers.slice(0, -keepRecent);

    return new Set(old);
}

export function trimTranscript(
    messages: readonly Message[],
    options: TrimOptions,
): Trim {
    const uses = messages.flatMap((message) => message.toolUses);
    const rule: ClearRule = {
        uses: new Map(uses.map((use) => [use.tool_use_id, use])),
        keep: options.keep,
    };
    const old = findOldAnswers(messages, options.keepRecent);
    const cleared = [...old]
        .flatMap((message) => resultsOf(message))
        .filter((result) => findClearableTool(result, rule) !== null);

    return {
        messages: messages.map((message) =>
            old.has(message) ? clearMessage(message, rule) : message,
        ),
        results: cleared.length,
        tokens: cleared.reduce(
            (total, result) => total + estimateTokens(result.text),
            0,
        ),
    };
}
