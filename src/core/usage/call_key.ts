import type { Fields } from '../input';

export interface AnsweredCall {
    readonly tool: string;
    readonly input: Fields;
    readonly answer: string;
}

export function buildCallKey({ tool, input, answer }: AnsweredCall): string {
    const texts = Object.entries(input)
        .filter(([, value]) => typeof value === 'string')
        .map(([name, value]) => `${name}=${String(value)}`);

    return [tool, answer.length, ...texts.toSorted()].join('\n');
}
