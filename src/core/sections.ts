export function joinSections(sections: ReadonlyArray<string | null>): string {
    return sections.filter((section) => section !== null).join('\n\n');
}

export function renderList(
    title: string,
    items: readonly string[],
): string | null {
    if (items.length === 0) {
        return null;
    }

    return [title, ...items.map((item) => `- ${item}`)].join('\n');
}
