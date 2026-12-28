import { atom, read, update } from 'claude-code';
import type { Atom, EngineInterface, On } from 'claude-code';

import type { TrimPlan } from '../core/context/trim';
import { buildCallKey } from '../core/usage/call_key';
import {
    addCounts,
    describeTrim,
    readCounts,
    renderCounts,
} from '../core/usage/counts';
import type { CountChange } from '../core/usage/counts';
import { describeError } from './errors';

const STORE_KEY = 'counts';

const clearedCalls: Atom<readonly string[]> = atom(
    { plugin: 'recontext', key: 'clearedCalls' },
    [],
);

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

export async function changeCounts(
    $: EngineInterface,
    change: CountChange,
): Promise<void> {
    await store($, change).catch((error: unknown) => {
        $.ui.log(
            `recontext could not update its counts: ${describeError(error)}`,
        );
    });
}

export async function countTrim(
    $: EngineInterface,
    plan: TrimPlan,
): Promise<void> {
    const keys = plan.map(({ call }) => buildCallKey(call.tool, call.input));

    await update($, clearedCalls, (current) => [...current, ...keys]);
    await changeCounts($, describeTrim(plan));
}

export async function countRefetch(
    $: EngineInterface,
    callKey: string,
): Promise<void> {
    const calls = await read($, clearedCalls);

    if (!calls.includes(callKey)) {
        return;
    }

    await update($, clearedCalls, (current) => {
        const position = current.indexOf(callKey);

        return current.filter((_, index) => index !== position);
    });
    await changeCounts($, { refetches: 1 });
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
