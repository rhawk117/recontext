import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import { composeNudge } from '../src/core/nudge.ts';

const SITUATION = {
    fill: { tokens: 260_000, limit: 367_000 },
    trim: { messages: [], results: 42, tokens: 120_000 },
    canResume: true,
};

const LITTLE_TO_CLEAR = {
    ...SITUATION,
    trim: { messages: [], results: 1, tokens: 1000 },
};

const HABITS =
    'From here on, read the part of a file you need, and give broad searches to a subagent.';

const DEPTH =
    'There is room to finish this properly, so keep working at your normal depth.';

const COMPACT = `When the current step and its checks are done, call mcp__recontext__compact with a checkpoint. It compacts the conversation, puts your checkpoint back word for word and resumes you straight after. ${DEPTH}`;

const CHECKPOINT = `When the current step is done, save a checkpoint with mcp__recontext__checkpoint. It is put back word for word if the conversation is compacted. ${HABITS} ${DEPTH}`;

function level(): fc.Arbitrary<'trim' | 'compact'> {
    return fc.constantFrom('trim', 'compact');
}

describe('composeNudge', { tags: ['core', 'unit'] }, () => {
    test('suggests a checkpoint and a trim when it frees enough', () => {
        expect(composeNudge('trim', SITUATION)).toBe(
            `Your context holds many old tool results. When the current step is done, save a checkpoint with mcp__recontext__checkpoint, then call mcp__recontext__trim. It clears those results, keeps your recent ones, every error and all messages, and resumes you straight after. ${HABITS} ${DEPTH}`,
        );
    });

    test('suggests only a checkpoint when a trim would free too little', () => {
        expect(composeNudge('trim', LITTLE_TO_CLEAR)).toBe(CHECKPOINT);
    });

    test('suggests compacting at the last level', () => {
        expect(composeNudge('compact', SITUATION)).toBe(COMPACT);
    });
});

describe('composeNudge', { tags: ['core', 'property'] }, () => {
    test.prop([level()])(
        'offers only a checkpoint when nobody can resume the turn',
        (reached) => {
            const nudge = composeNudge(reached, {
                ...SITUATION,
                canResume: false,
            });

            expect(nudge).toBe(CHECKPOINT);
        },
    );

    test.prop([level(), fc.boolean()])(
        'gives no figures, whatever the situation',
        (reached, canResume) => {
            const nudge = composeNudge(reached, { ...SITUATION, canResume });

            expect(nudge).not.toMatch(/\d/);
        },
    );
});
