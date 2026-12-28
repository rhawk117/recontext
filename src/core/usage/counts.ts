import { countTokens } from '../context/trim';
import type { TrimPlan } from '../context/trim';
import { readFields, readWholeNumber } from '../input';

export interface Counts {
    readonly trims: number;
    readonly clearedResults: number;
    readonly clearedTokens: number;
    readonly refetches: number;
    readonly chosenCompactions: number;
    readonly automaticCompactions: number;
    readonly manualCompactions: number;
}

export type CountChange = Partial<Counts>;

const FULL_PERCENT = 100;
const THOUSAND = 1000;

function buildCounts(countOf: (name: keyof Counts) => number): Counts {
    return {
        trims: countOf('trims'),
        clearedResults: countOf('clearedResults'),
        clearedTokens: countOf('clearedTokens'),
        refetches: countOf('refetches'),
        chosenCompactions: countOf('chosenCompactions'),
        automaticCompactions: countOf('automaticCompactions'),
        manualCompactions: countOf('manualCompactions'),
    };
}

export function readCounts(stored: unknown): Counts {
    const fields = readFields(stored);

    return buildCounts((name) => readWholeNumber(fields[name]) ?? 0);
}

export function addCounts(counts: Counts, change: CountChange): Counts {
    return buildCounts((name) => counts[name] + (change[name] ?? 0));
}

export function describeTrim(plan: TrimPlan): CountChange {
    return {
        trims: 1,
        clearedResults: plan.length,
        clearedTokens: countTokens(plan),
    };
}

export function describeCompaction(
    trigger: string,
    isOwn: boolean,
): CountChange {
    if (isOwn) {
        return { chosenCompactions: 1 };
    }

    if (trigger === 'manual') {
        return { manualCompactions: 1 };
    }

    return { automaticCompactions: 1 };
}

function findRefetchPercent({ refetches, clearedResults }: Counts): number {
    if (clearedResults === 0) {
        return 0;
    }

    return Math.round((refetches / clearedResults) * FULL_PERCENT);
}

export function renderCounts(counts: Counts): string {
    const { trims, clearedResults, clearedTokens, refetches } = counts;
    const thousands = Math.round(clearedTokens / THOUSAND);
    const percent = findRefetchPercent(counts);

    return [
        'recontext, all sessions so far',
        '',
        `Trims: ${trims}, clearing ${clearedResults} tool results (about ${thousands}k tokens)`,
        `Fetched again later: ${refetches} of ${clearedResults} (${percent}%). If this is high, raise keepRecent`,
        `Compactions: ${counts.chosenCompactions} chosen by Claude, ${counts.automaticCompactions} automatic, ${counts.manualCompactions} by you. If most are automatic, lower compactPercent`,
    ].join('\n');
}
