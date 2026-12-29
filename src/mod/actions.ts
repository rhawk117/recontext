import type { EngineInterface } from 'claude-code';

import {
    carryOn,
    CLEARED,
    describeSkipped,
    NO_ACTION,
    NOT_CLEARED,
    startAction,
} from '../core/actions';
import type { Action, ActionState } from '../core/actions';
import { recordFreedContext } from './counts';
import { describeError } from './errors';
import { startOver } from './memory';

let current: ActionState = NO_ACTION;
let isOwnStep = false;

export function queueAction(action: Action): void {
    current = { status: 'queued', action };
    isOwnStep = true;
}

export function endStep(): boolean {
    const wasOwnStep = isOwnStep;

    isOwnStep = false;

    if (!wasOwnStep) {
        current = carryOn(current);
    }

    return wasOwnStep;
}

export function clearAction(): ActionState {
    const previous = current;

    current = NO_ACTION;
    isOwnStep = false;

    return previous;
}

async function perform($: EngineInterface, action: Action): Promise<string> {
    if (action.task === 'resume') {
        return NOT_CLEARED;
    }

    const skip = await startOver($, action.note);

    if (skip !== null) {
        return describeSkipped(skip);
    }

    recordFreedContext($, 'clears');
    $.ui.toast('recontext: Claude cleared its context');

    return CLEARED;
}

function startIn(session: number): Action | null {
    if (current.status !== 'queued') {
        return null;
    }

    current = startAction(current, session);

    if (current.status !== 'running') {
        return null;
    }

    return current.action;
}

export async function startQueuedAction(
    $: EngineInterface,
): Promise<Action | null> {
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
