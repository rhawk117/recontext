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

    test('starts what is queued, only once and only in its own session', () => {
        const work = {
            session: 7,
            action: { kind: 'trim', keep: ['a.ts'] },
        } as const;
        const running: ActionState = { status: 'running', ...work };

        expect(startAction({ status: 'queued', ...work }, 7)).toEqual(running);
        expect(startAction({ status: 'queued', ...work }, 8)).toEqual({
            status: 'none',
        });
        expect(startAction(running, 7)).toBe(running);
        expect(startAction(NO_ACTION, 7)).toEqual({ status: 'none' });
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
