import type { Fields } from '../input';

const RESERVED_KEYS: ReadonlySet<string> = new Set([
    'tool',
    'tool_use_id',
    'agentId',
]);

export function buildCallKey(tool: string, input: Fields): string {
    const texts = Object.entries(input)
        .filter(([name]) => !RESERVED_KEYS.has(name))
        .filter(([, value]) => typeof value === 'string')
        .map(([name, value]) => `${name}=${String(value)}`);

    return [tool, ...texts.toSorted()].join('\n');
}
