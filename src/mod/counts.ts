import type { EngineInterface, On } from 'claude-code';

import type { TrimPlan } from '../core/context/trim';
import type { Settings } from '../core/settings';
import { buildCallKey } from '../core/usage/call_key';
import type { AnsweredCall } from '../core/usage/call_key';
import {
    addCounts,
    describeTrim,
    readCounts,
    renderCounts,
} from '../core/usage/counts';
import type { CountChange } from '../core/usage/counts';
import { renderHeldTools } from '../core/usage/tool_use';
import { runUnawaited } from './errors';
import { changeStored } from './stored';
import { listHeldTools } from './tool_loading';

const STORE_KEY = 'counts';

const clearedCalls = new Map<number, Set<string>>();

export function changeCounts($: EngineInterface, change: CountChange): void {
    const saving = changeStored($, {
        key: STORE_KEY,
        change: (stored) => ({ ...addCounts(readCounts(stored), change) }),
    });

    runUnawaited($, saving);
}

export function countTrim(
    $: EngineInterface,
    session: number,
    plan: TrimPlan,
): void {
    const keys = plan.map(({ call, result }) =>
        buildCallKey({ ...call, answer: result.text }),
    );
    const earlier = clearedCalls.get(session) ?? [];

    clearedCalls.set(session, new Set([...earlier, ...keys]));
    changeCounts($, describeTrim(plan));
}

export function countRefetches(
    $: EngineInterface,
    session: number,
    calls: () => readonly AnsweredCall[],
): void {
    const cleared = clearedCalls.get(session);

    if (cleared == null || cleared.size === 0) {
        return;
    }

    const keys = calls().map((call) => buildCallKey(call));
    const refetches = keys.filter((key) => cleared.delete(key)).length;

    if (refetches > 0) {
        changeCounts($, { refetches });
    }
}

export async function registerCommand($: EngineInterface): Promise<void> {
    await $.command.register({
        name: 'recontext',
        description: 'Show what recontext trimmed and compacted so far',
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
