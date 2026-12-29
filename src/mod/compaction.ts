import type { EngineInterface, On } from 'claude-code';

import type { Message } from '../core/context/transcript';
import { extendInstructions } from '../core/memory/summary';
import { nameCompaction } from '../core/usage/counts';
import { clearAction } from './actions';
import { noteFreedContext } from './context';
import { recordFreedContext } from './counts';
import { restoreAgent, restoreMain } from './memory';

async function followCompaction(
    $: EngineInterface,
    trigger: string,
    kept: readonly Message[],
): Promise<void> {
    recordFreedContext($, nameCompaction(trigger));
    await Promise.all([noteFreedContext($), restoreMain($, kept)]);
    clearAction();
}

export function registerCompaction(on: On): void {
    on('session.compact', async ($, e, next) => {
        const instructions = extendInstructions(e.instructions ?? null);
        const compacted = await next({ ...e, instructions });

        if (compacted.skip == null && e.trigger !== 'precompute') {
            const { messages: kept } = compacted;

            await (e.agentId == null
                ? followCompaction($, e.trigger, kept)
                : restoreAgent($, e.agentId, kept));
        }

        return compacted;
    }).catch((_api, e, next) => next(e));
}
