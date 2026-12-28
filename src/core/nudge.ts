import type { Fill, Level } from './fill';
import { isWorthTrimming } from './requests';
import type { Trim } from './transcript';

export interface Situation {
    readonly fill: Fill;
    readonly trim: Trim;
    readonly canResume: boolean;
}

const TRIM =
    'Your context holds many old tool results. When the current step is done, save a checkpoint with mcp__recontext__checkpoint, then call mcp__recontext__trim. It clears those results, keeps your recent ones, every error and all messages, and resumes you straight after.';

const COMPACT =
    'When the current step and its checks are done, call mcp__recontext__compact with a checkpoint. It compacts the conversation, puts your checkpoint back word for word and resumes you straight after.';

const CHECKPOINT =
    'When the current step is done, save a checkpoint with mcp__recontext__checkpoint. Its constraints and facts are put back word for word if the conversation is compacted.';

const HABITS =
    'From here on, read the part of a file you need, and give broad searches to the recontext:finder agent.';

const DEPTH =
    'There is room to finish this properly, so keep working at your normal depth.';

export const NEW_WORK =
    'If this request starts separate work, first call mcp__recontext__compact with this request as the goal. If it builds on the work so far, carry on.';

const SMALLEST_HINT_TOKENS = 72_000;
const HINT_INTERVAL_TOKENS = 20_000;

export function isHintDue(tokens: number, hintedAt: number): boolean {
    const grown = tokens < hintedAt ? tokens : tokens - hintedAt;

    return tokens >= SMALLEST_HINT_TOKENS && grown >= HINT_INTERVAL_TOKENS;
}

export function composeNudge(
    level: Exclude<Level, 'calm'>,
    situation: Situation,
): string {
    const { fill, trim, canResume } = situation;

    if (canResume && level === 'compact') {
        return [COMPACT, DEPTH].join(' ');
    }

    const action = canResume && isWorthTrimming(trim, fill) ? TRIM : CHECKPOINT;

    return [action, HABITS, DEPTH].join(' ');
}
