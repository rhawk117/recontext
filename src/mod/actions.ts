import { atom, read, update } from 'claude-code';
import type { Atom, EngineInterface } from 'claude-code';

import {
    describeDone,
    describeSkipped,
    NO_ACTION,
    startAction,
} from '../core/actions';
import type { Action, ActionState } from '../core/actions';
import { describeError } from './errors';

const actionState: Atom<ActionState> = atom(
    { plugin: 'recontext', key: 'actionState' },
    NO_ACTION,
);

async function replaceState(
    $: EngineInterface,
    change: (state: ActionState) => ActionState,
): Promise<ActionState> {
    let previous = NO_ACTION;

    await update($, actionState, (state) => {
        previous = state;

        return change(state);
    });

    return previous;
}

export async function queueAction(
    $: EngineInterface,
    action: Action,
): Promise<void> {
    await replaceState($, () => ({ status: 'queued', action }));
}

export async function clearAction($: EngineInterface): Promise<ActionState> {
    return replaceState($, () => NO_ACTION);
}

export async function startQueuedAction(
    $: EngineInterface,
): Promise<Action | null> {
    const previous = await replaceState($, (state) => startAction(state));

    if (previous.status !== 'queued') {
        return null;
    }

    return previous.action;
}

export async function readRunningAction(
    $: EngineInterface,
): Promise<Action | null> {
    const state = await read($, actionState);

    if (state.status !== 'running') {
        return null;
    }

    return state.action;
}

async function perform($: EngineInterface, action: Action): Promise<string> {
    const { skip } = await $.session.compact();

    if (skip != null) {
        return describeSkipped(skip);
    }

    $.ui.toast('recontext freed up context');

    return describeDone(action);
}

export async function runAction(
    $: EngineInterface,
    action: Action,
): Promise<void> {
    const outcome = await perform($, action).catch((error: unknown) =>
        describeSkipped(describeError(error)),
    );

    const { status } = await clearAction($);

    if (status === 'running') {
        await $.prompt.submit({ text: outcome });
    }
}
