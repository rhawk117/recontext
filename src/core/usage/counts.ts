import { readFields, readWholeNumber } from '../input';

export interface Counts {
    readonly chosenCompactions: number;
    readonly automaticCompactions: number;
    readonly manualCompactions: number;
}

export function readCounts(stored: unknown): Counts {
    const fields = readFields(stored);

    return {
        chosenCompactions: readWholeNumber(fields['chosenCompactions']) ?? 0,
        automaticCompactions:
            readWholeNumber(fields['automaticCompactions']) ?? 0,
        manualCompactions: readWholeNumber(fields['manualCompactions']) ?? 0,
    };
}

export function nameCompaction(trigger: string, isOwn: boolean): keyof Counts {
    if (isOwn) {
        return 'chosenCompactions';
    }

    return trigger === 'manual' ? 'manualCompactions' : 'automaticCompactions';
}

export function addCompaction(counts: Counts, kind: keyof Counts): Counts {
    return { ...counts, [kind]: counts[kind] + 1 };
}

export function renderCounts(counts: Counts): string {
    return [
        'recontext, all sessions so far',
        '',
        `Compactions: ${counts.chosenCompactions} chosen by Claude, ${counts.automaticCompactions} automatic, ${counts.manualCompactions} by you. If most are automatic, lower compactPercent`,
    ].join('\n');
}
