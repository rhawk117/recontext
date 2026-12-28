import { test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import {
    describeDone,
    describeSkipped,
    NO_ACTION,
    QUEUED,
    startAction,
} from '../src/core/actions.ts';
import type { ActionState } from '../src/core/actions.ts';

describe('actions', { tags: ['core', 'unit'] }, () => {
    test('says when a queued action runs', () => {
        expect(QUEUED).toBe(
            'Queued. End your turn now with one short line. This runs once your turn has ended and no background agent is working, and then you are resumed.',
        );
    });

    test('starts only what is queued, and only once', () => {
        const action = { kind: 'trim', keep: ['a.ts'] } as const;
        const running: ActionState = { status: 'running', action };

        expect(startAction({ status: 'queued', action })).toEqual(running);
        expect(startAction(running)).toBe(running);
        expect(startAction(NO_ACTION)).toEqual({ status: 'none' });
    });

    test('resumes with what happened', () => {
        expect([
            describeDone({ kind: 'trim', keep: [] }),
            describeDone({ kind: 'compact' }),
            describeSkipped('a hook said no'),
        ]).toEqual([
            'Your old tool results are cleared. Everything else is still in your context. Carry on with your next step.',
            'The conversation was compacted, and what you saved is back in your context. Carry on from there.',
            'The context was left as it was: a hook said no. Carry on with your next step.',
        ]);
    });
});
