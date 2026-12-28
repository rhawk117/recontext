import type { EngineInterface } from 'claude-code';

import { applyOverride, findLevel, isHigher } from '../core/context/fill';
import type { Fill, FillLevel } from '../core/context/fill';
import {
    isJustCompacted,
    isNewWorkHintDue,
    NOT_MEASURED,
} from '../core/context/growth';
import { composeNudge, NEW_WORK_HINT } from '../core/context/nudge';
import type { Settings } from '../core/settings';

export interface Reading {
    readonly session: number;
    readonly fill: Fill;
}

let canResume = false;

const compactionPoints = new Map<number, number>();
const announcedLevels = new Map<number, FillLevel>();
const compactedTokens = new Map<number, number>();
const settledTokens = new Map<number, number>();

export function setCanResume(isInteractive: boolean): void {
    canResume = isInteractive;
}

function setBaseline(session: number, tokens: number): void {
    compactedTokens.set(session, tokens);
    settledTokens.set(session, tokens);
}

export function asksForSaves(): boolean {
    return canResume;
}

export async function noteCompaction($: EngineInterface): Promise<void> {
    const { startedAt } = await $.session.usage();

    compactionPoints.clear();
    setBaseline(startedAt, NOT_MEASURED);
}

async function findCompactionPoint(
    $: EngineInterface,
    window: number,
): Promise<number> {
    const known = compactionPoints.get(window);

    if (known != null) {
        return known;
    }

    const [{ context }, override] = await Promise.all([
        $.session.usage({ breakdown: 'summary' }),
        $.env.get('CLAUDE_AUTOCOMPACT_PCT_OVERRIDE'),
    ]);
    const { autoCompactThreshold = window } = context.breakdown ?? {};
    const point = applyOverride(autoCompactThreshold, override ?? null);

    compactionPoints.set(window, point);

    return point;
}

export async function readContext($: EngineInterface): Promise<Reading> {
    const { startedAt, context } = await $.session.usage();
    const limit = await findCompactionPoint($, context.window);
    const tokens = context.tokens ?? NOT_MEASURED;

    if (compactedTokens.get(startedAt) === NOT_MEASURED) {
        setBaseline(startedAt, tokens);
    }

    return { session: startedAt, fill: { tokens, limit } };
}

export function hasJustCompacted({ session, fill }: Reading): boolean {
    return isJustCompacted(fill.tokens, compactedTokens.get(session) ?? null);
}

export function findNudge(
    { session, fill }: Reading,
    settings: Settings,
): string | null {
    if (!canResume) {
        return null;
    }

    const level = findLevel(fill, settings);
    const previous = announcedLevels.get(session) ?? 'calm';

    announcedLevels.set(session, level);

    if (level === 'calm' || !isHigher(level, previous)) {
        return null;
    }

    return composeNudge(level);
}

export async function findNewWorkHint(
    $: EngineInterface,
): Promise<string | null> {
    if (!canResume) {
        return null;
    }

    const { session, fill } = await readContext($);

    if (!isNewWorkHintDue(fill, settledTokens.get(session) ?? 0)) {
        return null;
    }

    settledTokens.set(session, fill.tokens);

    return NEW_WORK_HINT;
}
