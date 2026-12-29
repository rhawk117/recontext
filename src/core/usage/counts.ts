import { readFields, readWholeNumber } from '../input';

export interface Counts {
    readonly clears: number;
    readonly automaticCompactions: number;
    readonly manualCompactions: number;
}

export function readCounts(stored: unknown): Counts {
    const fields = readFields(stored);

    return {
        clears: readWholeNumber(fields['clears']) ?? 0,
        automaticCompactions:
            readWholeNumber(fields['automaticCompactions']) ?? 0,
        manualCompactions: readWholeNumber(fields['manualCompactions']) ?? 0,
    };
}

export function nameCompaction(trigger: string): keyof Counts {
    return trigger === 'manual' ? 'manualCompactions' : 'automaticCompactions';
}

export function addOne(counts: Counts, kind: keyof Counts): Counts {
    return { ...counts, [kind]: counts[kind] + 1 };
}

export function renderCounts(counts: Counts): string {
    return [
        'recontext, all sessions so far',
        '',
        `Context cleared by Claude: ${counts.clears}`,
        `Compactions: ${counts.automaticCompactions} automatic, ${counts.manualCompactions} by you`,
    ].join('\n');
}
