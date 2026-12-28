import { CHECKPOINT_TOOL, COMPACT_TOOL } from '../tool_names';

export type Advice = 'save' | 'compact';

interface Nudge {
    readonly order: string;
    readonly reason: string;
    readonly steps: readonly string[];
    readonly after: string;
}

const FINISH =
    'Finish what is half done first: the remaining edits in this file, or the fix for a check that just failed. Run its check.';

const FINISH_LAST = `${FINISH} Leave everything else for after.`;

const CONTENTS =
    'the goal, every limit the user gave, what is done and what proves it, what is left, and the next step';

const HABITS =
    'From then on, read the part of a file you need, and give broad searches to the recontext:finder agent.';

const DEPTH =
    'There is room to finish this properly, so keep your normal depth and checks.';

const NUDGES: Readonly<Record<Advice, Nudge>> = {
    save: {
        order: 'Save a checkpoint at the end of this step.',
        reason: 'If the conversation is compacted, only what you saved comes back word for word.',
        steps: [
            FINISH,
            `Call ${CHECKPOINT_TOOL} with ${CONTENTS}.`,
            'Carry on with the next step.',
        ],
        after: `${HABITS} ${DEPTH}`,
    },
    compact: {
        order: 'Compact at the end of this step.',
        reason: 'Otherwise it happens by itself soon, in the middle of whatever you are doing then.',
        steps: [
            FINISH_LAST,
            `Call ${COMPACT_TOOL} with ${CONTENTS}.`,
            "End your turn with one short line. You are resumed straight after, with your checkpoint and the user's own messages put back word for word.",
        ],
        after: DEPTH,
    },
};

export const NEW_WORK_HINT: string = [
    '**Before you start, decide whether this request is separate from the work so far.**',
    '',
    `- **Separate** (another goal, and it needs little of what is in your context): call ${COMPACT_TOOL} first, with this request as the goal. Then end your turn with one short line, and you are resumed to do it.`,
    '- **It builds on the work so far:** start on it now.',
].join('\n');

export function composeNudge(advice: Advice): string {
    const { order, reason, steps, after } = NUDGES[advice];
    const numbered = steps.map((step, index) => `${index + 1}. ${step}`);

    return [`**${order}** ${reason}`, numbered.join('\n'), after].join('\n\n');
}
