import type { ContextCategory, EngineInterface } from 'claude-code';

import { estimateStart } from '../core/context/growth';
import type { Occasion } from '../core/context/growth';
import { DEFAULT_TTL } from '../core/context/price';
import { composeReminder } from '../core/context/reminder';
import { countCharacters } from '../core/memory/message_log';
import { hasReminders, readContext, takeReminder } from './context';
import type { Reading } from './context';
import { readMessages } from './memory';
import { readPrice } from './pricing';

function countListed(categories: readonly ContextCategory[]): number {
    return categories
        .filter(({ id, kind }) => kind === 'used' && id !== 'messages')
        .reduce((total, { tokens }) => total + tokens, 0);
}

async function describeSituation(
    $: EngineInterface,
    { tokens, firstTokens }: Reading,
    occasion: Occasion,
): Promise<string> {
    const [{ context, promptCache }, log] = await Promise.all([
        $.session.usage({ breakdown: 'summary' }),
        readMessages($),
    ]);

    const listed = countListed(context.breakdown?.categories ?? []);

    return composeReminder({
        occasion,
        tokens,
        startTokens: estimateStart(firstTokens, listed),
        messageCharacters: countCharacters(log.messages),
        price: readPrice(context.breakdown?.model ?? ''),
        ttl: promptCache?.ttl ?? DEFAULT_TTL,
    });
}

export async function findReminder(
    $: EngineInterface,
    occasion: Occasion,
): Promise<string | null> {
    if (!hasReminders()) {
        return null;
    }

    const reading = await readContext($);

    if (!takeReminder(reading, occasion)) {
        return null;
    }

    return describeSituation($, reading, occasion);
}
