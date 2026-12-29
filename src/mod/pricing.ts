import type { SessionUsage } from 'claude-code';

import {
    DEFAULT_TTL,
    ENOUGH_REQUESTS,
    measurePrice,
    weighTokens,
} from '../core/context/price';
import type { Price, Request } from '../core/context/price';

interface Measured {
    readonly model: string;
    readonly price: Price;
}

let measured: Measured | null = null;
let dollarsSpent = 0;
let requests: readonly Request[] = [];

export function needsRequests(): boolean {
    return measured === null;
}

export function addRequest({
    cost,
    context: { breakdown },
    promptCache,
}: SessionUsage): void {
    const before = dollarsSpent;

    dollarsSpent = cost?.usd ?? 0;

    const dollars = dollarsSpent - before;
    const counts = breakdown?.apiUsage ?? null;

    if (breakdown == null || counts === null || dollars <= 0) {
        return;
    }

    if (cost?.hasUnknownPrice === true) {
        return;
    }

    const fresh = weighTokens({
        input: counts.input_tokens,
        cached: counts.cache_creation_input_tokens,
        output: counts.output_tokens,
        ttl: promptCache?.ttl ?? DEFAULT_TTL,
    });
    const request = { dollars, fresh, read: counts.cache_read_input_tokens };

    requests = [...requests, request].slice(-ENOUGH_REQUESTS);

    const price = measurePrice(requests);

    if (price !== null) {
        measured = { model: breakdown.model, price };
    }
}

export function readPrice(model: string): Price | null {
    if (measured === null) {
        return null;
    }

    if (measured.model !== model) {
        measured = null;
        requests = [];

        return null;
    }

    return measured.price;
}
