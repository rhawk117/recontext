export function joinSections(sections: ReadonlyArray<string | null>): string {
    return sections.filter((section) => section !== null).join('\n\n');
}
