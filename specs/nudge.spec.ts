import { test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import { composeNudge } from '../src/core/nudge.ts';

const SITUATION = {
    fill: { tokens: 260_000, limit: 367_000 },
    trim: { messages: [], results: 42, tokens: 95_000 },
    hasCheckpoint: false,
    canResume: true,
};

const LITTLE_TO_CLEAR = {
    ...SITUATION,
    trim: { messages: [], results: 1, tokens: 1000 },
};

const OPENING = 'Context: 260k of 367k tokens used (70%).';

const LIMIT =
    'The conversation is compacted automatically at about 367k tokens, possibly in the middle of a step.';

const COMPACT = `${OPENING} ${LIMIT} To choose the moment yourself, finish the current step and its checks, then call mcp__recontext__compact with a checkpoint. You are resumed straight after.`;

const SAVE =
    'At your next natural pause, save a checkpoint with mcp__recontext__checkpoint. You get it back word for word after any compaction.';

describe('composeNudge', { tags: ['core', 'unit'] }, () => {
    test('asks for a checkpoint and says there is room at the first level', () => {
        expect(composeNudge('notice', SITUATION)).toBe(
            `${OPENING} There is room to finish this properly, so keep working at your normal depth. ${SAVE} From here on, read the part of a file you need instead of the whole file, and give broad searches to a subagent.`,
        );
    });

    test('asks for an update when a checkpoint exists', () => {
        const nudge = composeNudge('notice', {
            ...SITUATION,
            hasCheckpoint: true,
        });

        expect(nudge).toContain('bring your checkpoint up to date with');
    });

    test('suggests a trim when it would free enough', () => {
        expect(composeNudge('trim', SITUATION)).toBe(
            `${OPENING} About 95k tokens are old tool results. When the current step is done, call mcp__recontext__trim to clear them. Your recent results, every error and all of your own messages stay, and you are resumed straight after.`,
        );
    });

    test('suggests compacting when a trim would free too little', () => {
        expect(composeNudge('trim', LITTLE_TO_CLEAR)).toBe(COMPACT);
    });

    test('suggests compacting at the last level', () => {
        expect(composeNudge('compact', SITUATION)).toBe(COMPACT);
    });

    const levels = [{ level: 'trim' }, { level: 'compact' }] as const;

    test.each(levels)(
        'offers only a checkpoint at $level when nobody can resume the turn',
        ({ level }) => {
            const nudge = composeNudge(level, {
                ...SITUATION,
                canResume: false,
            });

            expect(nudge).toBe(`${OPENING} ${LIMIT} ${SAVE}`);
        },
    );
});
