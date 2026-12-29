import type { ContextCategory, EngineInterface } from 'claude-code';

import { estimateStart } from '../core/context/growth';
import type { Occasion } from '../core/context/growth';
import { findPrice } from '../core/context/price';
import { composeReminder } from '../core/context/reminder';
import { countCharacters } from '../core/memory/message_log';
import { hasReminders, readContext, takeReminder } from './context';
import type { Reading } from './context';
import { readMessages } from './memory';

const DEFAULT_TTL = '1h';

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
    const [{ context, promptCache }, model, log] = await Promise.all([
        $.session.usage({ breakdown: 'summary' }),
        $.session.model(),
        readMessages($),
    ]);

    const listed = countListed(context.breakdown?.categories ?? []);

    return composeReminder({
        occasion,
        tokens,
        startTokens: estimateStart(firstTokens, listed),
        messageCharacters: countCharacters(log.messages),
        price: findPrice(model),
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
