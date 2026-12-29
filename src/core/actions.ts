export type Action =
    | {
          readonly task: 'clear';
          readonly session: number;
          readonly note: string;
      }
    | { readonly task: 'resume'; readonly session: number };

export type ActionState =
    | { readonly status: 'none' }
    | {
          readonly status: 'queued' | 'running';
          readonly action: Action;
      };

export const NO_ACTION: ActionState = { status: 'none' };

export const QUEUED =
    'Queued. End your turn now with one short line. This runs once your turn has ended and no background agent is working, and then you are resumed.';

export const CLEARED =
    'Your context was cleared, so any request above to clear it is done. Carry on with the next step in your note.';

export const NOT_CLEARED =
    'Your turn ended, but nothing was cleared, because your context had just been freed up. Carry on with your next step.';

export function startAction(state: ActionState, session: number): ActionState {
    if (state.status !== 'queued') {
        return state;
    }

    if (state.action.session !== session) {
        return NO_ACTION;
    }

    return { ...state, status: 'running' };
}

export function carryOn(state: ActionState): ActionState {
    if (state.status === 'queued' && state.action.task === 'resume') {
        return NO_ACTION;
    }

    return state;
}

export function describeSkipped(reason: string): string {
    return `The context was left as it was: ${reason}. Carry on with your next step.`;
}
