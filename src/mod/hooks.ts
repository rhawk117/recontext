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
import {
    clearAction,
    readRunningAction,
    runAction,
    startQueuedAction,
} from './actions';
import { findNewWorkHint, findNudge } from './context';
import { changeCounts, countTrim } from './counts';
import { describeError } from './errors';
import { restoreAgent, restoreMain } from './memory';
import {
    isUserPrompt,
    recordCall,
    recordPrompt,
    recordTurnStart,
    startsTurn,
} from './recording';

const PLUGIN = 'recontext';

interface Annotated {
    readonly context?: readonly string[];
}

function addNote<T extends Annotated>(
    target: T,
    note: string,
): T & Required<Annotated> {
    return { ...target, context: [...(target.context ?? []), note] };
}

function registerTurnHooks(on: On): void {
    on('turn.start', async ($, e, next) => {
        await recordTurnStart($, e);

        return next(e);
    }).catch((_api, e, next) => next(e));

    on('turn.complete', async ($, e, next) => {
        if (e.agentId == null && e.reason !== 'answer') {
            await clearAction($);
        }

        return next(e);
    }).catch((_api, e, next) => next(e));

    on('session.state', { status: 'idle' }, async ($, e, next) => {
        const action = await startQueuedAction($);

        if (action !== null) {
            runAction($, action).catch((error: unknown) => {
                $.ui.log(describeError(error));
            });
        }

        return next(e);
    });
}

function registerMessageHooks(on: On, settings: Settings): void {
    on('prompt.submit', async ($, e, next) => {
        if (!isUserPrompt(e)) {
            return next(e);
        }

        await clearAction($);

        const hint = startsTurn(e) ? await findNewWorkHint($) : null;
        const prompt = hint === null ? e : addNote(e, hint);
        const entered = await next(prompt);

        if (entered.drop == null) {
            await recordPrompt($, e, entered.text);
        }

        return entered;
    }).catch((_api, e, next) => next(e));

    on('tool.call', async ($, e, next) => {
        const answer = await next(e);

        if (e.agentId != null) {
            return answer;
        }

        await recordCall($, e, answer);

        if (answer.deny != null) {
            return answer;
        }

        const nudge = await findNudge($, settings);

        if (nudge === null) {
            return answer;
        }

        return addNote(answer, nudge);
    }).catch((_api, e, next) => next(e));
}

async function answerOwnAction(
    $: EngineInterface,
    messages: readonly SessionMessage[],
    settings: Settings,
): Promise<SessionCompactResult | null> {
    const action = await readRunningAction($);

    if (action === null) {
        return { skip: 'the user spoke first' };
    }

    if (action.kind === 'compact') {
        return null;
    }

    const { keepRecent } = settings;
    const plan = planTrim(messages, { keepRecent, keep: action.keep });

    await countTrim($, plan);

    return { messages: applyTrim(messages, plan) };
}

function registerCompactionHook(on: On, settings: Settings): void {
    on('session.compact', async ($, e, next) => {
        const isOwn = next.origin.plugin === PLUGIN;
        const answer = isOwn
            ? await answerOwnAction($, e.messages, settings)
            : null;

        if (answer !== null) {
            return answer;
        }

        const instructions = extendInstructions(e.instructions ?? null);
        const compacted = await next({ ...e, instructions });

        if (compacted.skip != null || e.trigger === 'precompute') {
            return compacted;
        }

        if (e.agentId != null) {
            await restoreAgent($, e.agentId, compacted.messages);

            return compacted;
        }

        await restoreMain($, compacted.messages);
        await changeCounts($, describeCompaction(e.trigger, isOwn));

        if (!isOwn) {
            await clearAction($);
        }

        return compacted;
    }).catch((_api, e, next) => {
        if (next.called || next.origin.plugin !== PLUGIN) {
            return next(e);
        }

        return { skip: 'recontext could not prepare it' };
    });
}

export function registerHooks(on: On, settings: Settings): void {
    registerTurnHooks(on);
    registerMessageHooks(on, settings);
    registerCompactionHook(on, settings);
}
