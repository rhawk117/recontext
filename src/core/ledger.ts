import type { Trim } from './transcript';

export interface Ledger {
    readonly trims: number;
    readonly clearedResults: number;
    readonly clearedTokens: number;
    readonly fetchedAgain: number;
    readonly chosenCompactions: number;
    readonly automaticCompactions: number;
    readonly manualCompactions: number;
}

export type LedgerEntry = Partial<Ledger>;

export interface Call {
    readonly tool: string;
    readonly input: Readonly<Record<string, unknown>>;
}

const RESERVED_KEYS: ReadonlySet<string> = new Set([
    'tool',
    'tool_use_id',
    'agentId',
]);
const FULL_PERCENT = 100;
const THOUSAND = 1000;

function readCount(value: unknown): number {
    return typeof value === 'number' ? value : 0;
}

export function addEntry(stored: unknown, entry: LedgerEntry): Ledger {
    const before: LedgerEntry =
        typeof stored === 'object' && stored !== null ? stored : {};

    function add(key: keyof Ledger): number {
        return readCount(before[key]) + readCount(entry[key]);
    }

    return {
        trims: add('trims'),
        clearedResults: add('clearedResults'),
        clearedTokens: add('clearedTokens'),
        fetchedAgain: add('fetchedAgain'),
        chosenCompactions: add('chosenCompactions'),
        automaticCompactions: add('automaticCompactions'),
        manualCompactions: add('manualCompactions'),
    };
}

export function describeTrim(trim: Trim): LedgerEntry {
    return {
        trims: 1,
        clearedResults: trim.cleared.length,
        clearedTokens: trim.tokens,
    };
}

export function describeCompaction(trigger: string): LedgerEntry {
    switch (trigger) {
        case 'plugin':
            return { chosenCompactions: 1 };
        case 'manual':
            return { manualCompactions: 1 };
        default:
            return { automaticCompactions: 1 };
    }
}

export function fingerprint({ tool, input }: Call): string {
    const texts = Object.entries(input).flatMap(([key, value]) =>
        typeof value === 'string' && !RESERVED_KEYS.has(key)
            ? [`${key}=${value}`]
            : [],
    );

    return [tool, ...texts.toSorted()].join('\n');
}

export function renderLedger(stored: unknown): string {
    const ledger = addEntry(stored, {});
    const { clearedResults, fetchedAgain } = ledger;
    const share =
        clearedResults === 0
            ? 0
            : Math.round((fetchedAgain / clearedResults) * FULL_PERCENT);
    const thousands = Math.round(ledger.clearedTokens / THOUSAND);

    return [
        'recontext, all sessions so far',
        '',
        `Trims: ${ledger.trims}, clearing ${clearedResults} tool results (about ${thousands}k tokens)`,
        `Fetched again later: ${fetchedAgain} of ${clearedResults} (${share}%). If this is high, raise keepRecent`,
        `Compactions: ${ledger.chosenCompactions} chosen by Claude, ${ledger.automaticCompactions} automatic, ${ledger.manualCompactions} by you. If most are automatic, lower compactPercent`,
    ].join('\n');
}
