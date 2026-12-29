export interface Price {
    readonly input: number;
    readonly output: number;
    readonly read: number;
}

export interface Restart {
    readonly tokens: number;
    readonly written: number;
    readonly ttl: string;
}

const PER_MILLION = 1_000_000;
const HOUR_WRITE = 2;
const SHORT_WRITE = 1.25;
const STILL_CACHED_TOKENS = 12_000;

const OPUS: Price = { input: 4, output: 20, read: 0.2 };
const SONNET: Price = { input: 2, output: 10, read: 0.1 };
const FABLE: Price = { input: 8, output: 40, read: 0.2 };
const OLDER_FABLE: Price = { input: 10, output: 50, read: 0.25 };

const PRICES: ReadonlyArray<readonly [string, Price]> = [
    ['opus-5-6', OPUS],
    ['opus-5-5', OPUS],
    ['sonnet-5-6', SONNET],
    ['sonnet-5-5', SONNET],
    ['fable-5-2', FABLE],
    ['fable-5-1', OLDER_FABLE],
];

export function findPrice(model: string): Price | null {
    const found = PRICES.find(([name]) => model.includes(name));

    return found?.[1] ?? null;
}

export function priceReading(tokens: number, price: Price): number {
    return (tokens * price.read) / PER_MILLION;
}

export function priceRestart(
    { tokens, written, ttl }: Restart,
    price: Price,
): number {
    const share = ttl === '1h' ? HOUR_WRITE : SHORT_WRITE;
    const cached = Math.max(tokens - STILL_CACHED_TOKENS, 0);

    return (
        (written * price.output + cached * price.input * share) / PER_MILLION
    );
}
