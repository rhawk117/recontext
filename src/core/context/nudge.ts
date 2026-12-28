import { CHECKPOINT_TOOL, COMPACT_TOOL, TRIM_TOOL } from '../tool_names';
import type { FillLevel } from './fill';

export interface NudgeSituation {
    readonly level: Exclude<FillLevel, 'calm'>;
    readonly canResume: boolean;
    readonly isTrimWorthwhile: boolean;
}

const TRIM = `Your context holds many old tool results. When the current step is done, save a checkpoint with ${CHECKPOINT_TOOL}, then call ${TRIM_TOOL}. It clears those results, keeps your recent ones, every error and all messages, and resumes you straight after.`;

const COMPACT = `When the current step and its checks are done, call ${COMPACT_TOOL} with a checkpoint. It compacts the conversation, puts your checkpoint back word for word and resumes you straight after.`;

const SAVE = `When the current step is done, save a checkpoint with ${CHECKPOINT_TOOL}. Its constraints and facts are put back word for word if the conversation is compacted.`;

const HABITS =
    'From here on, read the part of a file you need, and give broad searches to the recontext:finder agent.';

const DEPTH =
    'There is room to finish this properly, so keep working at your normal depth.';

export const NEW_WORK_HINT: string = `If this request starts separate work, first call ${COMPACT_TOOL} with this request as the goal. If it builds on the work so far, carry on.`;

const SMALLEST_HINT_TOKENS = 72_000;
const HINT_INTERVAL_TOKENS = 20_000;

function chooseAdvice(situation: NudgeSituation): readonly string[] {
    const { level, canResume, isTrimWorthwhile } = situation;

    if (canResume && level === 'compact') {
        return [COMPACT];
    }

    if (canResume && isTrimWorthwhile) {
        return [TRIM, HABITS];
    }

    return [SAVE, HABITS];
}

export function composeNudge(situation: NudgeSituation): string {
    return [...chooseAdvice(situation), DEPTH].join(' ');
}

export function isNewWorkHintDue(tokens: number, hintedAt: number): boolean {
    const hasShrunk = tokens < hintedAt;
    const hasGrown = tokens >= hintedAt + HINT_INTERVAL_TOKENS;

    return tokens >= SMALLEST_HINT_TOKENS && (hasShrunk || hasGrown);
}
