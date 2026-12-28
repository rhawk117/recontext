import { atom, read, update } from 'claude-code';
import type { Atom, EngineInterface } from 'claude-code';

import { findLevel, isHigher } from '../core/context/fill';
import type { Fill, FillLevel } from '../core/context/fill';
import {
    composeNudge,
    isNewWorkHintDue,
    NEW_WORK_HINT,
} from '../core/context/nudge';
import { planTrim } from '../core/context/trim';
import type { TrimOptions, TrimPlan } from '../core/context/trim';
import { isWorthTrimming } from '../core/context/trim_policy';
import type { Settings } from '../core/settings';

const canResume: Atom<boolean> = atom(
    { plugin: 'recontext', key: 'canResume' },
    false,
);

const compactionPoint: Atom<number | null> = atom(
    { plugin: 'recontext', key: 'compactionPoint' },
    null,
);

const announcedLevel: Atom<FillLevel> = atom(
    { plugin: 'recontext', key: 'announcedLevel' },
    'calm',
);

const hintedAt: Atom<number> = atom(
    { plugin: 'recontext', key: 'hintedAt' },
    0,
);

export async function setCanResume(
    $: EngineInterface,
    isInteractive: boolean,
): Promise<void> {
    await update($, canResume, () => isInteractive);
}

export async function refreshCompactionPoint(
    $: EngineInterface,
): Promise<void> {
    const { context } = await $.session.usage({ breakdown: 'summary' });
    const point = context.breakdown?.autoCompactThreshold ?? context.window;

    await update($, compactionPoint, () => point);
}

export async function measureFill($: EngineInterface): Promise<Fill> {
    const { context } = await $.session.usage();
    const point = await read($, compactionPoint);

    return { tokens: context.tokens ?? 0, limit: point ?? context.window };
}

export async function planTrimNow(
    $: EngineInterface,
    options: TrimOptions,
): Promise<TrimPlan> {
    return planTrim(await $.session.messages(), options);
}

async function announce(
    $: EngineInterface,
    level: FillLevel,
): Promise<boolean> {
    let isNew = false;

    await update($, announcedLevel, (previous) => {
        isNew = isHigher(level, previous);

        return level;
    });

    return isNew;
}

export async function findNudge(
    $: EngineInterface,
    settings: Settings,
): Promise<string | null> {
    const fill = await measureFill($);
    const level = findLevel(fill, settings);
    const isNew = await announce($, level);

    if (level === 'calm' || !isNew) {
        return null;
    }

    const { keepRecent } = settings;
    const plan = await planTrimNow($, { keepRecent, keep: [] });

    return composeNudge({
        level,
        canResume: await read($, canResume),
        isTrimWorthwhile: isWorthTrimming(plan, fill),
    });
}

export async function findNewWorkHint(
    $: EngineInterface,
): Promise<string | null> {
    const { tokens } = await measureFill($);
    const isDue = isNewWorkHintDue(tokens, await read($, hintedAt));

    if (!isDue || !(await read($, canResume))) {
        return null;
    }

    await update($, hintedAt, () => tokens);

    return NEW_WORK_HINT;
}
