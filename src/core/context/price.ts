export interface Price {
    readonly fresh: number;
    readonly read: number;
}

export interface Tokens {
    readonly input: number;
    readonly cached: number;
    readonly output: number;
    readonly ttl: string;
}

export interface Request {
    readonly dollars: number;
    readonly fresh: number;
    readonly read: number;
}

export interface Restart {
    readonly tokens: number;
    readonly written: number;
    readonly ttl: string;
}

const OUTPUT = 5;
const HOUR_WRITE = 2;
const SHORT_WRITE = 1.25;
const STILL_CACHED_TOKENS = 12_000;
const ALLOWED_ERROR = 0.001;

export const DEFAULT_TTL = '1h';
export const ENOUGH_REQUESTS = 3;

export function weighTokens({ input, cached, output, ttl }: Tokens): number {
    const write = ttl === '1h' ? HOUR_WRITE : SHORT_WRITE;

    return input + cached * write + output * OUTPUT;
}

function addUp(
    requests: readonly Request[],
    weigh: (request: Request) => number,
): number {
    return requests.reduce((total, request) => total + weigh(request), 0);
}

function solve(requests: readonly Request[]): Price {
    const freshFresh = addUp(requests, ({ fresh }) => fresh * fresh);
    const freshRead = addUp(requests, ({ fresh, read }) => fresh * read);
    const readRead = addUp(requests, ({ read }) => read * read);
    const freshPaid = addUp(requests, ({ fresh, dollars }) => fresh * dollars);
    const readPaid = addUp(requests, ({ read, dollars }) => read * dollars);
    const divisor = freshFresh * readRead - freshRead * freshRead;

    return {
        fresh: (freshPaid * readRead - readPaid * freshRead) / divisor,
        read: (freshFresh * readPaid - freshRead * freshPaid) / divisor,
    };
}

function explains(price: Price, { dollars, fresh, read }: Request): boolean {
    const expected = fresh * price.fresh + read * price.read;

    return Math.abs(expected - dollars) <= dollars * ALLOWED_ERROR;
}

export function measurePrice(requests: readonly Request[]): Price | null {
    if (requests.length < ENOUGH_REQUESTS) {
        return null;
    }

    const price = solve(requests);
    const isPlausible = price.read > 0 && price.read < price.fresh;

    if (!isPlausible) {
        return null;
    }

    return requests.every((request) => explains(price, request)) ? price : null;
}

export function priceReading(tokens: number, price: Price): number {
    return tokens * price.read;
}

export function priceRestart(
    { tokens, written, ttl }: Restart,
    price: Price,
): number {
    const cached = Math.max(tokens - STILL_CACHED_TOKENS, 0);
    const fresh = weighTokens({ input: 0, cached, output: written, ttl });

    return fresh * price.fresh;
}
