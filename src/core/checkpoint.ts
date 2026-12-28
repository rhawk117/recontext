export interface Checkpoint {
    readonly goal: string;
    readonly state: string;
    readonly next: string;
    readonly keep: readonly string[];
}

export function readText(value: unknown): string | null {
    if (typeof value !== 'string') {
        return null;
    }

    const text = value.trim();

    return text === '' ? null : text;
}

export function readTexts(value: unknown): readonly string[] {
    if (!Array.isArray(value)) {
        return [];
    }

    return value.flatMap((item) => readText(item) ?? []);
}

export function readCheckpoint(
    input: Readonly<Record<string, unknown>>,
): Checkpoint | null {
    const goal = readText(input['goal']);
    const state = readText(input['state']);
    const next = readText(input['next']);

    if (goal === null || state === null || next === null) {
        return null;
    }

    return { goal, state, next, keep: readTexts(input['keep']) };
}

export function renderCheckpoint(checkpoint: Checkpoint): string {
    const { goal, state, next, keep } = checkpoint;
    const facts = keep.map((fact) => `- ${fact}`);
    const kept = facts.length === 0 ? [] : ['', 'Keep in mind:', ...facts];

    return [
        `Goal: ${goal}`,
        '',
        `State: ${state}`,
        ...kept,
        '',
        `Next: ${next}`,
    ].join('\n');
}
