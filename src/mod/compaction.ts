import type {
    EngineInterface,
    On,
    SessionCompactResult,
    SessionMessage,
} from 'claude-code';

import { applyTrim, planTrim } from '../core/context/trim';
import { extendInstructions } from '../core/memory/summary';
import type { Settings } from '../core/settings';
import { describeCompaction } from '../core/usage/counts';
import { clearAction, readRunningAction } from './actions';
import { forgetCompactionPoints } from './context';
import { changeCounts, countTrim } from './counts';
import { restoreAgent, restoreMain } from './memory';

const PLUGIN = 'recontext';

function answerOwnAction(
    $: EngineInterface,
    messages: readonly SessionMessage[],
    settings: Settings,
): SessionCompactResult | null {
    const running = readRunningAction();

    if (running === null) {
        return { skip: 'the user spoke first' };
    }

    const { session, action } = running;

    if (action.kind === 'compact') {
        return null;
    }

    const { keepRecent } = settings;
    const plan = planTrim(messages, { keepRecent, keep: action.keep });

    countTrim($, session, plan);

    return { messages: applyTrim(messages, plan) };
}

export function registerCompaction(on: On, settings: Settings): void {
    on('session.compact', async ($, e, next) => {
        const isOwn = next.origin.plugin === PLUGIN;
        const answer = isOwn ? answerOwnAction($, e.messages, settings) : null;

        if (answer !== null) {
            return answer;
        }

        const instructions = extendInstructions(e.instructions ?? null);
        const compacted = await next({ ...e, instructions });

        if (compacted.skip != null || e.trigger === 'precompute') {
            return compacted;
        }

        const { messages: kept } = compacted;

        if (e.agentId != null) {
            await restoreAgent($, e.agentId, kept);

            return compacted;
        }

        changeCounts($, describeCompaction(e.trigger, isOwn));
        forgetCompactionPoints();
        await restoreMain($, { before: e.messages, kept });

        if (!isOwn) {
            clearAction();
        }

        return compacted;
    }).catch((_api, e, next) => {
        if (next.called || next.origin.plugin !== PLUGIN) {
            return next(e);
        }

        return { skip: 'recontext could not prepare it' };
    });
}
