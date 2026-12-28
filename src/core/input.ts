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

function readBlock(block: unknown): string {
    const { text, content } = readFields(block);

    return readContent(text ?? content);
}

export function readContent(value: unknown): string {
    if (typeof value === 'string') {
        return value;
    }

    if (!Array.isArray(value)) {
        return '';
    }

    return value.map((block) => readBlock(block)).join('\n');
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
