export interface Action {
    readonly task: 'compact' | 'resume';
    readonly session: number;
}

export type ActionState =
    | { readonly status: 'none' }
    | ({ readonly status: 'queued' | 'running' } & Action);

export const NO_ACTION: ActionState = { status: 'none' };

export const QUEUED =
    'Queued. End your turn now with one short line. This runs once your turn has ended and no background agent is working, and then you are resumed.';

export const COMPACTED =
    'The conversation was compacted, and what you saved is back in your context. Carry on from there.';

export const NOT_COMPACTED =
    'Your turn ended, but nothing was compacted, because that had just happened. Carry on with your next step.';

export function startAction(state: ActionState, session: number): ActionState {
    if (state.status !== 'queued') {
        return state;
    }

    if (state.session !== session) {
        return NO_ACTION;
    }

    return { ...state, status: 'running' };
}

export function carryOn(state: ActionState): ActionState {
    if (state.status === 'queued' && state.task === 'resume') {
        return NO_ACTION;
    }

    return state;
}

export function describeSkipped(reason: string): string {
    return `The context was left as it was: ${reason}. Carry on with your next step.`;
}
