export interface ToolCount {
    readonly tool: string;
    readonly calls: number;
}

export type ToolTally = readonly ToolCount[];

export function countTool(tally: ToolTally, tool: string): ToolTally {
    if (!tally.some((count) => count.tool === tool)) {
        return [...tally, { tool, calls: 1 }];
    }

    return tally.map((count) =>
        count.tool === tool ? { tool, calls: count.calls + 1 } : count,
    );
}

export function totalCalls(tally: ToolTally): number {
    return tally.reduce((total, count) => total + count.calls, 0);
}

export function rankTools(tally: ToolTally): ToolTally {
    return tally.toSorted((left, right) => right.calls - left.calls);
}
