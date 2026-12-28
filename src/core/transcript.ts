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
    readonly cleared: readonly ToolUse[];
    readonly tokens: number;
}

interface ClearRule {
    readonly uses: ReadonlyMap<string, ToolUse>;
    readonly keep: readonly string[];
}

const CHARACTERS_PER_TOKEN = 4;

function estimateTokens(text: string): number {
    return Math.round(text.length / CHARACTERS_PER_TOKEN);
}

function mentions(use: ToolUse, wanted: string): boolean {
    return Object.values(use.input).some(
        (value) => typeof value === 'string' && value.includes(wanted),
    );
}

function describeCleared(tool: string): string {
    return `[${tool} result cleared. Run it again if you need it.]`;
}

function findReplacement(result: ToolResult, rule: ClearRule): string | null {
    const use = rule.uses.get(result.tool_use_id) ?? null;

    if (use === null || result.isError) {
        return null;
    }

    const text = describeCleared(use.tool);
    const isLonger = result.text.length > text.length;
    const isKept = rule.keep.some((wanted) => mentions(use, wanted));

    return isLonger && !isKept ? text : null;
}

function clearResult(result: ToolResult, rule: ClearRule): ToolResult {
    const text = findReplacement(result, rule);

    return text === null
        ? result
        : { tool_use_id: result.tool_use_id, text, isError: false };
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
        .filter((result) => findReplacement(result, rule) !== null);
    const clearedIds = new Set(cleared.map((result) => result.tool_use_id));

    return {
        messages: messages.map((message) =>
            old.has(message) ? clearMessage(message, rule) : message,
        ),
        cleared: uses.filter((use) => clearedIds.has(use.tool_use_id)),
        tokens: cleared.reduce(
            (total, result) => total + estimateTokens(result.text),
            0,
        ),
    };
}
