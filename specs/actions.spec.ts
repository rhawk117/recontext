import { test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import {
    carryOn,
    CLEARED,
    describeSkipped,
    NO_ACTION,
    NOT_CLEARED,
    QUEUED,
    startAction,
} from '../src/core/actions.ts';
import type { Action, ActionState } from '../src/core/actions.ts';

const CLEAR: Action = { task: 'clear', session: 7, note: 'Patch auth.ts' };
const RESUME: Action = { task: 'resume', session: 7 };

describe('actions', { tags: ['core', 'unit'] }, () => {
    test('says when a queued action runs', () => {
        expect(QUEUED).toBe(
            'Queued. End your turn now with one short line. This runs once your turn has ended and no background agent is working, and then you are resumed.',
        );
    });

    test('starts what is queued, only once and only in its own session', () => {
        const queued: ActionState = { status: 'queued', action: CLEAR };
        const running: ActionState = { status: 'running', action: CLEAR };

        expect(startAction(queued, 7)).toEqual(running);
        expect(startAction(queued, 8)).toEqual({ status: 'none' });
        expect(startAction(running, 7)).toBe(running);
        expect(startAction(NO_ACTION, 7)).toEqual({ status: 'none' });
    });

    test('drops only a waiting resume when the work goes on', () => {
        const states: ActionState[] = [
            { status: 'queued', action: RESUME },
            { status: 'running', action: RESUME },
            { status: 'queued', action: CLEAR },
            NO_ACTION,
        ];

        expect(states.map((state) => carryOn(state).status)).toEqual([
            'none',
            'running',
            'queued',
            'none',
        ]);
    });

    test('resumes with what happened', () => {
        expect([
            CLEARED,
            NOT_CLEARED,
            describeSkipped('a hook said no'),
        ]).toEqual([
            'Your context was cleared, so any request above to clear it is done. Carry on with the next step in your note.',
            'Your turn ended, but nothing was cleared, because your context had just been freed up. Carry on with your next step.',
            'The context was left as it was: a hook said no. Carry on with your next step.',
        ]);
    });
});
