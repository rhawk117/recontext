import type { EngineInterface, JsonValue } from 'claude-code';

export interface StoredChange {
    readonly key: string;
    readonly change: (stored: unknown) => JsonValue;
}

export async function changeStored(
    $: EngineInterface,
    { key, change }: StoredChange,
): Promise<void> {
    const held = await $.store.get(key, { isVersioned: true });
    const { isSet } = await $.store.set(key, change(held.value), {
        ifVersion: held.version,
    });

    if (!isSet) {
        await changeStored($, { key, change });
    }
}
