import type { EngineInterface, On } from 'claude-code';

import { addEntry, renderLedger } from '../core/ledger';
import type { LedgerEntry } from '../core/ledger';

const KEY = 'ledger';

async function store($: EngineInterface, entry: LedgerEntry): Promise<void> {
    const held = await $.store.get(KEY, { isVersioned: true });
    const { isSet } = await $.store.set(KEY, addEntry(held.value, entry), {
        ifVersion: held.version,
    });

    if (!isSet) {
        await store($, entry);
    }
}

export async function addToLedger(
    $: EngineInterface,
    entry: LedgerEntry,
): Promise<void> {
    await store($, entry).catch((error: unknown) => {
        $.ui.log(`recontext could not update its counts: ${String(error)}`);
    });
}

export async function registerCommand($: EngineInterface): Promise<void> {
    await $.command.register({
        name: 'recontext',
        description: 'Show what recontext trimmed and compacted so far',
    });
}

export function registerLedger(on: On): void {
    on('command.run', { command: 'recontext' }, async ($) => ({
        text: renderLedger(await $.store.get(KEY)),
        isTextDisplayOnly: true,
    }));
}
