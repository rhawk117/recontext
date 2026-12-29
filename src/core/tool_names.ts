const PREFIX = 'mcp__recontext__';

export const CLEAR_TOOL = 'mcp__recontext__clear';

export function isOwnTool(tool: string): boolean {
    return tool.startsWith(PREFIX);
}
