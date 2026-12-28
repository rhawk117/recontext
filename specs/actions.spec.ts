import { test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import {
    carryOn,
    COMPACTED,
    describeSkipped,
    NO_ACTION,
    NOT_COMPACTED,
    QUEUED,
    startAction,
} from '../src/core/actions.ts';
import type { Action, ActionState } from '../src/core/actions.ts';

describe('actions', { tags: ['core', 'unit'] }, () => {
    test('says when a queued action runs', () => {
        expect(QUEUED).toBe(
            'Queued. End your turn now with one short line. This runs once your turn has ended and no background agent is working, and then you are resumed.',
        );
    });

    test('starts what is queued, only once and only in its own session', () => {
        const action: Action = { task: 'compact', session: 7 };
        const queued: ActionState = { status: 'queued', ...action };
        const running: ActionState = { status: 'running', ...action };

        expect(startAction(queued, 7)).toEqual(running);
        expect(startAction(queued, 8)).toEqual({ status: 'none' });
        expect(startAction(running, 7)).toBe(running);
        expect(startAction(NO_ACTION, 7)).toEqual({ status: 'none' });
    });

    test('drops only a waiting resume when the work goes on', () => {
        const states: ActionState[] = [
            { status: 'queued', task: 'resume', session: 7 },
            { status: 'running', task: 'resume', session: 7 },
            { status: 'queued', task: 'compact', session: 7 },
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
            COMPACTED,
            NOT_COMPACTED,
            describeSkipped('a hook said no'),
        ]).toEqual([
            'The conversation was compacted, and what you saved is back in your context. Carry on from there.',
            'Your turn ended, but nothing was compacted, because that had just happened. Carry on with your next step.',
            'The context was left as it was: a hook said no. Carry on with your next step.',
        ]);
    });
});
