import { describeFill, formatTokens } from './fill';
import type { Fill, Level } from './fill';
import { isWorthTrimming } from './requests';
import type { Trim } from './transcript';

export interface Situation {
    readonly fill: Fill;
    readonly trim: Trim;
    readonly hasCheckpoint: boolean;
    readonly canResume: boolean;
}

const NOTICE_HABITS =
    'From here on, read the part of a file you need instead of the whole file, and give broad searches to a subagent.';

const TAKE_YOUR_TIME =
    'There is room to finish this properly, so keep working at your normal depth.';

function describeCheckpoint(hasCheckpoint: boolean): string {
    const action = hasCheckpoint
        ? 'bring your checkpoint up to date'
        : 'save a checkpoint';

    return `At your next natural pause, ${action} with mcp__recontext__checkpoint. You get it back word for word after any compaction.`;
}

function describeLimit(fill: Fill): string {
    return `The conversation is compacted automatically at about ${formatTokens(fill.limit)} tokens, possibly in the middle of a step.`;
}

function adviseTrim(trim: Trim): string {
    const size = formatTokens(trim.tokens);

    return `About ${size} tokens are old tool results. When the current step is done, call mcp__recontext__trim to clear them. Your recent results, every error and all of your own messages stay, and you are resumed straight after.`;
}

function adviseCompact(fill: Fill): string {
    return `${describeLimit(fill)} To choose the moment yourself, finish the current step and its checks, then call mcp__recontext__compact with a checkpoint. You are resumed straight after.`;
}

function adviseRoom({ fill, trim }: Situation): string {
    return isWorthTrimming(trim, fill) ? adviseTrim(trim) : adviseCompact(fill);
}

export function composeNudge(
    level: Exclude<Level, 'calm'>,
    situation: Situation,
): string {
    const { fill, hasCheckpoint, canResume } = situation;
    const checkpoint = describeCheckpoint(hasCheckpoint);
    const opening = describeFill(fill);

    if (level === 'notice') {
        return [opening, TAKE_YOUR_TIME, checkpoint, NOTICE_HABITS].join(' ');
    }

    if (!canResume) {
        return [opening, describeLimit(fill), checkpoint].join(' ');
    }

    const advice =
        level === 'trim' ? adviseRoom(situation) : adviseCompact(fill);

    return [opening, advice].join(' ');
}
