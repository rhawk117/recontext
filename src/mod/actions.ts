import type { EngineInterface } from 'claude-code';

import {
    describeDone,
    describeSkipped,
    NO_ACTION,
    startAction,
} from '../core/actions';
import type { Action, ActionState, Assignment } from '../core/actions';
import { describeError } from './errors';

let current: ActionState = NO_ACTION;

export function queueAction(assignment: Assignment): void {
    current = { status: 'queued', ...assignment };
}

export function clearAction(): ActionState {
    const previous = current;

    current = NO_ACTION;

    return previous;
}

export function readRunningAction(): Assignment | null {
    if (current.status !== 'running') {
        return null;
    }

    return current;
}

async function perform($: EngineInterface, action: Action): Promise<string> {
    const { skip } = await $.session.compact();

    if (skip != null) {
        return describeSkipped(skip);
    }

    $.ui.toast('recontext freed up context');

    return describeDone(action);
}

function startIn(session: number): Assignment | null {
    if (current.status !== 'queued') {
        return null;
    }

    current = startAction(current, session);

    return readRunningAction();
}

export async function startQueuedAction(
    $: EngineInterface,
): Promise<Assignment | null> {
    if (current.status !== 'queued') {
        return null;
    }

    const { startedAt } = await $.session.usage();

    return startIn(startedAt);
}

export async function runAction(
    $: EngineInterface,
    action: Action,
): Promise<void> {
    const outcome = await perform($, action).catch((error: unknown) =>
        describeSkipped(describeError(error)),
    );
    const { status } = clearAction();

    if (status === 'running') {
        await $.prompt.submit({ text: outcome });
    }
}
