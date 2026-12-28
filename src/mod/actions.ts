import type { EngineInterface } from 'claude-code';

import {
    carryOn,
    COMPACTED,
    describeSkipped,
    NO_ACTION,
    NOT_COMPACTED,
    startAction,
} from '../core/actions';
import type { Action, ActionState } from '../core/actions';
import { describeError } from './errors';

let current: ActionState = NO_ACTION;

export function queueAction(action: Action): void {
    current = { status: 'queued', ...action };
}

export function noteWork(): void {
    current = carryOn(current);
}

export function clearAction(): ActionState {
    const previous = current;

    current = NO_ACTION;

    return previous;
}

export function isRunning(): boolean {
    return current.status === 'running';
}

async function perform(
    $: EngineInterface,
    task: Action['task'],
): Promise<string> {
    if (task === 'resume') {
        return NOT_COMPACTED;
    }

    const { skip } = await $.session.compact();

    if (skip != null) {
        return describeSkipped(skip);
    }

    $.ui.toast('recontext freed up context');

    return COMPACTED;
}

function startIn(session: number): Action['task'] | null {
    if (current.status !== 'queued') {
        return null;
    }

    current = startAction(current, session);

    if (current.status !== 'running') {
        return null;
    }

    return current.task;
}

export async function startQueuedAction(
    $: EngineInterface,
): Promise<Action['task'] | null> {
    if (current.status !== 'queued') {
        return null;
    }

    const { startedAt } = await $.session.usage();

    return startIn(startedAt);
}

export async function runAction(
    $: EngineInterface,
    task: Action['task'],
): Promise<void> {
    const outcome = await perform($, task).catch((error: unknown) =>
        describeSkipped(describeError(error)),
    );
    const { status } = clearAction();

    if (status === 'running') {
        await $.prompt.submit({ text: outcome });
    }
}
