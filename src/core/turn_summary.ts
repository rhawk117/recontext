import type { Settings } from './settings';
import { rankTools, totalCalls } from './tool_tally';
import type { ToolTally } from './tool_tally';

export function summarizeTurn(
    tally: ToolTally,
    settings: Settings,
): string | null {
    const total = totalCalls(tally);

    if (total < settings.minimumCalls) {
        return null;
    }

    const parts = rankTools(tally).map(({ tool, calls }) => `${tool} ${calls}`);
    const noun = total === 1 ? 'tool call' : 'tool calls';

    return `${total} ${noun}: ${parts.join(', ')}`;
}
