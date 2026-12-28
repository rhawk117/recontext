import type { EngineInterface } from 'claude-code';

export function describeError(error: unknown): string {
    if (error instanceof Error) {
        return error.message;
    }

    return String(error);
}

export function runUnawaited($: EngineInterface, work: Promise<void>): void {
    work.catch((error: unknown) => {
        $.ui.log(`recontext: ${describeError(error)}`);
    });
}
