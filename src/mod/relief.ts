import type { EngineInterface, On } from 'claude-code';

import {
    resumeAfterCompact,
    resumeAfterFailure,
    resumeAfterTrim,
} from '../core/requests';
import type { PendingAction } from '../core/requests';
import { renderSaved } from '../core/restore';
import type { Settings } from '../core/settings';
import { trimTranscript } from '../core/transcript';
import type { Message, TrimOptions } from '../core/transcript';
import { findMissing } from '../core/words';
import { planTrim } from './gauge';
import {
    readPending,
    readSavedCheckpoint,
    readWords,
    writePending,
} from './state';

const PLUGIN = 'recontext';

const SUMMARY_INSTRUCTIONS =
    'Keep every limit, request and correction the user gave, in their own words. Keep the reasons behind decisions, exact error messages, and the exact change each unfinished edit still needs.';

function addInstructions(given: string | null): string {
    return given === null
        ? SUMMARY_INSTRUCTIONS
        : `${given}\n\n${SUMMARY_INSTRUCTIONS}`;
}

function describeError(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
}

async function compact($: EngineInterface, next: string): Promise<string> {
    const { skip } = await $.session.compact();

    if (skip != null) {
        return resumeAfterFailure(skip, next);
    }

    $.ui.toast('context compacted');

    return resumeAfterCompact(next);
}

async function trim(
    $: EngineInterface,
    options: TrimOptions,
    next: string,
): Promise<string> {
    const plan = await planTrim($, options);
    const { skip } = await $.session.compact();

    if (skip != null) {
        return resumeAfterFailure(skip, next);
    }

    $.ui.toast('context trimmed');

    return resumeAfterTrim(plan, next);
}

function relieve(
    $: EngineInterface,
    action: PendingAction,
    settings: Settings,
): Promise<string> {
    if (action.kind === 'compact') {
        return compact($, action.next);
    }

    const { keepRecent } = settings;

    return trim($, { keepRecent, keep: action.keep }, action.next);
}

async function runPending(
    $: EngineInterface,
    settings: Settings,
): Promise<void> {
    const action = await readPending($);

    if (action === null) {
        return;
    }

    const resume = await relieve($, action, settings).catch((error: unknown) =>
        resumeAfterFailure(describeError(error), action.next),
    );
    const current = await readPending($);

    if (current === null) {
        return;
    }

    await writePending($, null);
    await $.prompt.submit({ text: resume });
}

async function restore(
    $: EngineInterface,
    messages: readonly Message[],
): Promise<void> {
    const words = await readWords($);
    const text = renderSaved({
        checkpoint: await readSavedCheckpoint($),
        words: findMissing(words, messages),
    });

    await $.session.append({
        message: { type: 'user', content: [{ type: 'text', text }] },
    });
}

export function registerRelief(on: On, settings: Settings): void {
    on('turn.complete', async ($, e, next) => {
        if (e.agentId == null && e.reason !== 'answer') {
            await writePending($, null);
        }

        return next(e);
    });

    on('session.state', { status: 'idle' }, async ($, e, next) => {
        await runPending($, settings).catch((error: unknown) => {
            $.ui.log(describeError(error));
        });

        return next(e);
    });

    on('session.compact', async ($, e, next) => {
        if (e.agentId != null) {
            return next(e);
        }

        const action = await readPending($);

        if (next.origin.plugin === PLUGIN && action?.kind === 'trim') {
            const { keepRecent } = settings;
            const options = { keepRecent, keep: action.keep };

            return { messages: trimTranscript(e.messages, options).messages };
        }

        const instructions = addInstructions(e.instructions ?? null);
        const compacted = await next({ ...e, instructions });

        if (compacted.skip == null && e.trigger !== 'precompute') {
            await restore($, compacted.messages);
        }

        return compacted;
    }).catch((_api, e, next) =>
        next.called || next.origin.plugin !== PLUGIN
            ? next(e)
            : { skip: 'recontext could not prepare it' },
    );
}
