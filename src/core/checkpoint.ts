export interface Checkpoint {
    readonly goal: string;
    readonly constraints: readonly string[];
    readonly state: string;
    readonly facts: readonly string[];
    readonly next: string;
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

    return {
        goal,
        constraints: readTexts(input['constraints']),
        state,
        facts: readTexts(input['facts']),
        next,
    };
}

function renderList(title: string, items: readonly string[]): string[] {
    const lines = items.map((item) => `- ${item}`);

    return items.length === 0 ? [] : [`${title}\n${lines.join('\n')}`];
}

export function renderCheckpoint(checkpoint: Checkpoint): string {
    const { goal, constraints, state, facts, next } = checkpoint;

    return [
        `Goal: ${goal}`,
        ...renderList('The user asked you to stick to this:', constraints),
        `State: ${state}`,
        ...renderList('Facts:', facts),
        `Next: ${next}`,
    ].join('\n\n');
}
