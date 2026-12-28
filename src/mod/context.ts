import type { EngineInterface } from 'claude-code';

import { findLevel, isHigher } from '../core/context/fill';
import type { Fill, FillLevel } from '../core/context/fill';
import {
    composeNudge,
    findAdvice,
    isNewWorkHintDue,
    NEW_WORK_HINT,
} from '../core/context/nudge';
import type { Advice } from '../core/context/nudge';
import { planTrim } from '../core/context/trim';
import type { TrimOptions, TrimPlan } from '../core/context/trim';
import { isWorthTrimming } from '../core/context/trim_policy';
import type { Settings } from '../core/settings';

export interface Reading {
    readonly session: number;
    readonly fill: Fill;
}

let canResume = false;

const compactionPoints = new Map<number, number>();
const announcedLevels = new Map<number, FillLevel>();
const hintedTokens = new Map<number, number>();

export function setCanResume(isInteractive: boolean): void {
    canResume = isInteractive;
}

export function forgetCompactionPoints(): void {
    compactionPoints.clear();
}

async function findCompactionPoint(
    $: EngineInterface,
    window: number,
): Promise<number> {
    const known = compactionPoints.get(window);

    if (known != null) {
        return known;
    }

    const { context } = await $.session.usage({ breakdown: 'summary' });
    const point = context.breakdown?.autoCompactThreshold ?? window;

    compactionPoints.set(window, point);

    return point;
}

export async function readContext($: EngineInterface): Promise<Reading> {
    const { startedAt, context } = await $.session.usage();
    const limit = await findCompactionPoint($, context.window);

    return { session: startedAt, fill: { tokens: context.tokens ?? 0, limit } };
}

export async function planTrimNow(
    $: EngineInterface,
    options: TrimOptions,
): Promise<TrimPlan> {
    return planTrim(await $.session.messages(), options);
}

function announce(session: number, level: FillLevel): boolean {
    const previous = announcedLevels.get(session) ?? 'calm';

    announcedLevels.set(session, level);

    return isHigher(level, previous);
}

async function settleAdvice(
    $: EngineInterface,
    fill: Fill,
    settings: Settings,
): Promise<Advice> {
    const advice = findAdvice(findLevel(fill, settings), canResume);

    if (advice !== 'trim') {
        return advice;
    }

    const { keepRecent } = settings;
    const plan = await planTrimNow($, { keepRecent, keep: [] });

    if (isWorthTrimming(plan, fill)) {
        return 'trim';
    }

    return 'save';
}

export async function findNudge(
    $: EngineInterface,
    { session, fill }: Reading,
    settings: Settings,
): Promise<string | null> {
    if (!announce(session, findLevel(fill, settings))) {
        return null;
    }

    return composeNudge(await settleAdvice($, fill, settings));
}

export async function findNewWorkHint(
    $: EngineInterface,
): Promise<string | null> {
    if (!canResume) {
        return null;
    }

    const { startedAt, context } = await $.session.usage();
    const tokens = context.tokens ?? 0;

    if (!isNewWorkHintDue(tokens, hintedTokens.get(startedAt) ?? 0)) {
        return null;
    }

    hintedTokens.set(startedAt, tokens);

    return NEW_WORK_HINT;
}
