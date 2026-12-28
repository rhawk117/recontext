export type Fields = Readonly<Record<string, unknown>>;

export function readFields(value: unknown): Fields {
    if (typeof value !== 'object' || value === null) {
        return {};
    }

    return { ...value };
}

export function readText(value: unknown): string | null {
    if (typeof value !== 'string' || value.trim() === '') {
        return null;
    }

    return value.trim();
}

export function readTexts(value: unknown): readonly string[] {
    if (!Array.isArray(value)) {
        return [];
    }

    return value.flatMap((item) => readText(item) ?? []);
}

export function readWholeNumber(value: unknown): number | null {
    if (typeof value !== 'number' || !Number.isSafeInteger(value)) {
        return null;
    }

    return value;
}
