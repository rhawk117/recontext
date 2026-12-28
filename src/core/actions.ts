export type Action =
    | { readonly kind: 'trim'; readonly keep: readonly string[] }
    | { readonly kind: 'compact' };

export type ActionState =
    | { readonly status: 'none' }
    | { readonly status: 'queued'; readonly action: Action }
    | { readonly status: 'running'; readonly action: Action };

export const NO_ACTION: ActionState = { status: 'none' };

export const QUEUED =
    'Queued. End your turn now with one short line. This runs once your turn has ended and no background agent is working, and then you are resumed.';

const TRIMMED =
    'Your old tool results are cleared. Everything else is still in your context. Carry on with your next step.';

const COMPACTED =
    'The conversation was compacted, and what you saved is back in your context. Carry on from there.';

export function startAction(state: ActionState): ActionState {
    if (state.status !== 'queued') {
        return state;
    }

    return { status: 'running', action: state.action };
}

export function describeDone(action: Action): string {
    if (action.kind === 'trim') {
        return TRIMMED;
    }

    return COMPACTED;
}

export function describeSkipped(reason: string): string {
    return `The context was left as it was: ${reason}. Carry on with your next step.`;
}
