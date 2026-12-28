import type { EngineInterface } from 'claude-code';

import type { Fill } from '../core/fill';
import { trimTranscript } from '../core/transcript';
import type { Trim, TrimOptions } from '../core/transcript';
import { readLimit, writeLimit } from './state';

export async function refreshLimit($: EngineInterface): Promise<void> {
    const { context } = await $.session.usage({ breakdown: 'summary' });
    const threshold = context.breakdown?.autoCompactThreshold ?? context.window;

    await writeLimit($, threshold);
}

export async function readFill($: EngineInterface): Promise<Fill | null> {
    const { context } = await $.session.usage();
    const known = await readLimit($);
    const tokens = context.tokens ?? null;

    return tokens === null ? null : { tokens, limit: known ?? context.window };
}

export async function planTrim(
    $: EngineInterface,
    options: TrimOptions,
): Promise<Trim> {
    const messages = await $.session.messages();

    return trimTranscript(messages, options);
}
