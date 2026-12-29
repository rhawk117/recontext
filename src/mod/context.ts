import type { EngineInterface } from 'claude-code';

import {
    isJustFreed,
    isReminderDue,
    NOT_MEASURED,
} from '../core/context/growth';
import type { Occasion } from '../core/context/growth';
import { addRequest, needsRequests } from './pricing';

export interface Reading {
    readonly session: number;
    readonly tokens: number;
    readonly firstTokens: number;
}

let canResume = false;

const firstTokens = new Map<number, number>();
const freedTokens = new Map<number, number>();
const settledTokens = {
    step: new Map<number, number>(),
    request: new Map<number, number>(),
};

export function setCanResume(isInteractive: boolean): void {
    canResume = isInteractive;
}

export function hasReminders(): boolean {
    return canResume;
}

function setBaseline(session: number, tokens: number): void {
    freedTokens.set(session, tokens);
    settledTokens.step.set(session, tokens);
    settledTokens.request.set(session, tokens);
}

export async function noteFreedContext($: EngineInterface): Promise<void> {
    const { startedAt } = await $.session.usage();

    setBaseline(startedAt, NOT_MEASURED);
}

export async function readContext($: EngineInterface): Promise<Reading> {
    const usage = await $.session.usage(
        needsRequests() ? { breakdown: 'summary' } : {},
    );
    const { startedAt, context } = usage;

    addRequest(usage);

    const tokens = context.tokens ?? NOT_MEASURED;
    const first = firstTokens.get(startedAt) ?? tokens;

    if (first !== NOT_MEASURED) {
        firstTokens.set(startedAt, first);
    }

    if (freedTokens.get(startedAt) === NOT_MEASURED) {
        setBaseline(startedAt, tokens);
    }

    return { session: startedAt, tokens, firstTokens: first };
}

export function isJustFreedIn({ session, tokens }: Reading): boolean {
    return isJustFreed(tokens, freedTokens.get(session) ?? null);
}

export function takeReminder(
    { session, tokens }: Reading,
    occasion: Occasion,
): boolean {
    const settled = settledTokens[occasion].get(session) ?? 0;

    if (!isReminderDue(tokens, settled)) {
        return false;
    }

    settledTokens.step.set(session, tokens);

    if (occasion === 'request') {
        settledTokens.request.set(session, tokens);
    }

    return true;
}
