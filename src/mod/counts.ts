import type { EngineInterface, On } from 'claude-code';

import type { Settings } from '../core/settings';
import { addOne, readCounts, renderCounts } from '../core/usage/counts';
import type { Counts } from '../core/usage/counts';
import { renderHeldTools } from '../core/usage/tool_use';
import { runUnawaited } from './errors';
import { changeStored } from './stored';
import { listHeldTools } from './tool_loading';

const STORE_KEY = 'counts';

export function recordFreedContext(
    $: EngineInterface,
    kind: keyof Counts,
): void {
    const saving = changeStored($, {
        key: STORE_KEY,
        change: (stored) => ({ ...addOne(readCounts(stored), kind) }),
    });

    runUnawaited($, saving);
}

export async function registerCommand($: EngineInterface): Promise<void> {
    await $.command.register({
        name: 'recontext',
        description:
            'Show how often the context was cleared or compacted and which tools recontext holds back',
    });
}

export function registerCounts(on: On, { unusedDays }: Settings): void {
    on('command.run', { command: 'recontext' }, async ($) => {
        const [stored, held] = await Promise.all([
            $.store.get(STORE_KEY),
            listHeldTools($),
        ]);
        const counts = renderCounts(readCounts(stored));
        const tools = renderHeldTools(held, unusedDays);

        return { text: `${counts}\n${tools}`, isTextDisplayOnly: true };
    });
}
