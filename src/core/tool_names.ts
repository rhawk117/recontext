const PREFIX = 'mcp__recontext__';

export const CHECKPOINT_TOOL = 'mcp__recontext__checkpoint';
export const TRIM_TOOL = 'mcp__recontext__trim';
export const COMPACT_TOOL = 'mcp__recontext__compact';

export function isSavingTool(tool: string): boolean {
    return tool === CHECKPOINT_TOOL || tool === COMPACT_TOOL;
}

export function isOwnTool(tool: string): boolean {
    return tool.startsWith(PREFIX);
}
