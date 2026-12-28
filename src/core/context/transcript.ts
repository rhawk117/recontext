export interface ToolCall {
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
    toolUses: ToolCall[];
    toolResults?: ToolResult[];
}
