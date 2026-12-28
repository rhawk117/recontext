import type { On } from 'claude-code';

import { extendInstructions } from '../core/memory/summary';
import { nameCompaction } from '../core/usage/counts';
import { clearAction, isRunning } from './actions';
import { noteCompaction } from './context';
import { recordCompaction } from './counts';
import { restoreAgent, restoreMain } from './memory';

const PLUGIN = 'recontext';

export function registerCompaction(on: On): void {
    on('session.compact', async ($, e, next) => {
        const isOwn = next.origin.plugin === PLUGIN;

        if (isOwn && !isRunning()) {
            return { skip: 'the user spoke first' };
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

        const before = isOwn ? [] : e.messages;

        recordCompaction($, nameCompaction(e.trigger, isOwn));
        await Promise.all([
            noteCompaction($),
            restoreMain($, { before, kept }),
        ]);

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
