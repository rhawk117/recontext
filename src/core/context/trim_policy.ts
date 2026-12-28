import { COMPACT_TOOL } from '../tool_names';
import type { Fill, FillLevel } from './fill';
import { countTokens } from './trim';
import type { TrimPlan } from './trim';

export interface TrimRequest {
    readonly plan: TrimPlan;
    readonly fill: Fill;
    readonly level: FillLevel;
}

const SMALLEST_SHARE = 0.4;

const PLENTY_OF_ROOM =
    'Nothing was queued, because there is plenty of room. Carry on with the task.';

const TOO_LITTLE_TO_CLEAR =
    'Nothing was queued, because clearing old tool results would free too little.';

export function isWorthTrimming(plan: TrimPlan, fill: Fill): boolean {
    return plan.length > 0 && countTokens(plan) >= fill.tokens * SMALLEST_SHARE;
}

export function findTrimProblem(request: TrimRequest): string | null {
    const { plan, fill, level } = request;

    if (level === 'calm') {
        return PLENTY_OF_ROOM;
    }

    if (isWorthTrimming(plan, fill)) {
        return null;
    }

    if (level === 'compact') {
        return `${TOO_LITTLE_TO_CLEAR} Call ${COMPACT_TOOL} instead.`;
    }

    return `${TOO_LITTLE_TO_CLEAR} Carry on with the task.`;
}
