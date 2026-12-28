import { readFields, readWholeNumber } from '../input';

export type ToolUse = Readonly<Record<string, number>>;

export interface ToolMarks {
    readonly tools: readonly string[];
    readonly at: number;
}

export interface IdleCheck {
    readonly tool: string;
    readonly unusedDays: number;
}

export interface HeldTool {
    readonly name: string;
    readonly tokens: number;
}

export const ANY_TOOL = 'any tool';

const DAY = 86_400_000;

type Mark = readonly [tool: string, at: number];

function isMark(mark: readonly [string, number | null]): mark is Mark {
    return mark[1] !== null;
}

export function readToolUse(stored: unknown): ToolUse {
    const fields = Object.entries(readFields(stored));
    const marks = fields.map(
        ([tool, at]) => [tool, readWholeNumber(at)] as const,
    );

    return Object.fromEntries(marks.filter((mark) => isMark(mark)));
}

export function markTools(use: ToolUse, { tools, at }: ToolMarks): ToolUse {
    const marks = tools.map((tool) => [tool, at] as const);

    return { ...use, ...Object.fromEntries(marks) };
}

export function isUnknown(use: ToolUse, tool: string): boolean {
    return use[ANY_TOOL] != null && use[tool] == null;
}

export function isIdle(use: ToolUse, { tool, unusedDays }: IdleCheck): boolean {
    const unusedFor = (use[ANY_TOOL] ?? 0) - (use[tool] ?? Infinity);

    return unusedDays > 0 && unusedFor >= unusedDays * DAY;
}

export function renderHeldTools(
    tools: readonly HeldTool[],
    unusedDays: number,
): string {
    if (unusedDays === 0) {
        return 'Tools held back: none, because unusedDays is 0';
    }

    if (tools.length === 0) {
        return `Tools held back: none has gone unused for ${unusedDays} days yet`;
    }

    const names = tools.map(({ name }) => name).join(', ');
    const tokens = tools.reduce((total, tool) => total + tool.tokens, 0);

    return `Tools held back after ${unusedDays} days without use: ${names} (about ${tokens} tokens less in every request)`;
}
