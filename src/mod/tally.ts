import { atom, read, update } from 'claude-code';
import type { EngineInterface, On } from 'claude-code';

import type { Settings } from '../core/settings';
import { countTool } from '../core/tool_tally';
import type { ToolTally } from '../core/tool_tally';
import { summarizeTurn } from '../core/turn_summary';

const EMPTY_TALLY: ToolTally = [];

const tally = atom({ plugin: 'recontext', key: 'tally' }, EMPTY_TALLY);

async function announceTurn(
    $: EngineInterface,
    settings: Settings,
): Promise<void> {
    const finished = await read($, tally);
    const summary = summarizeTurn(finished, settings);

    await update($, tally, () => EMPTY_TALLY);

    if (summary !== null) {
        $.ui.toast(summary);
    }
}

export function registerTally(on: On, settings: Settings): void {
    on('tool.call', async ($, e, next) => {
        await update($, tally, (counts) => countTool(counts, e.tool));

        return next(e);
    }).catch((_api, e, next) => next(e));

    on('turn.complete', async ($, e, next) => {
        await announceTurn($, settings);

        return next(e);
    });
}
