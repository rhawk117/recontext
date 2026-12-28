import type { EngineInterface, On } from 'claude-code';

import type { TrimPlan } from '../core/context/trim';
import { buildCallKey } from '../core/usage/call_key';
import type { AnsweredCall } from '../core/usage/call_key';
import {
    addCounts,
    describeTrim,
    readCounts,
    renderCounts,
} from '../core/usage/counts';
import type { CountChange } from '../core/usage/counts';
import { runUnawaited } from './errors';

const STORE_KEY = 'counts';

const clearedCalls = new Map<number, Set<string>>();

async function store($: EngineInterface, change: CountChange): Promise<void> {
    const held = await $.store.get(STORE_KEY, { isVersioned: true });
    const counts = addCounts(readCounts(held.value), change);
    const { isSet } = await $.store.set(STORE_KEY, counts, {
        ifVersion: held.version,
    });

    if (!isSet) {
        await store($, change);
    }
}

export function changeCounts($: EngineInterface, change: CountChange): void {
    runUnawaited($, store($, change));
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

export function registerCounts(on: On): void {
    on('command.run', { command: 'recontext' }, async ($) => {
        const counts = readCounts(await $.store.get(STORE_KEY));

        return { text: renderCounts(counts), isTextDisplayOnly: true };
    });
}
