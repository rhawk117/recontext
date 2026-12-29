import { describe, expect, test } from 'claude-code/testing';
import type { Engine } from 'claude-code/testing';

import { fakeHost, SESSION, STEP, TYPED } from './support/host';

type Host = ReturnType<typeof fakeHost>;

interface Request {
    readonly written: number;
    readonly read: number;
}

const MILLION = 1_000_000;
const FRESH = 4 / MILLION;
const READ = 0.2 / MILLION;
const HOUR_WRITE = 2;

const FIRST: Request = { written: 29_000, read: 0 };
const SECOND: Request = { written: 2700, read: 29_000 };
const THIRD: Request = { written: 64_000, read: 32_000 };
const LATER: Request = { written: 1000, read: 96_000 };

function spend({ ledger }: Host, dollars: number): void {
    ledger.cost = { ...ledger.cost, usd: ledger.cost.usd + dollars };
}

async function takeStep(
    $: Engine,
    host: Host,
    { written, read }: Request,
): Promise<string> {
    spend(host, written * HOUR_WRITE * FRESH + read * READ);
    host.ledger.lastRequest = {
        input_tokens: 0,
        output_tokens: 0,
        cache_creation_input_tokens: written,
        cache_read_input_tokens: read,
    };

    const { additionalContext } = await $.classic.PostToolBatch(STEP);

    return (additionalContext ?? []).join('');
}

describe('the price in a reminder', () => {
    test('comes from what the first requests cost', async ($, on) => {
        const host = fakeHost(on, { tokens: 30_000 });

        await $.session.start(SESSION);
        await $.prompt.submit(TYPED);
        await takeStep($, host, FIRST);
        await takeStep($, host, SECOND);
        host.context.tokens = 96_000;

        const reminder = await takeStep($, host, THIRD);

        expect(reminder).toContain('for about $0.02 each time');
        expect(reminder).toContain('It costs the user about $0.19.');
    });

    test('stays out while too few requests are known', async ($, on) => {
        const host = fakeHost(on, { tokens: 30_000 });

        await $.session.start(SESSION);
        await $.prompt.submit(TYPED);
        await takeStep($, host, FIRST);
        host.context.tokens = 96_000;

        const reminder = await takeStep($, host, SECOND);

        expect(reminder).toContain('holds 96k tokens');
        expect(reminder).not.toContain('$');
    });

    test('waits until nothing else is in the cost', async ($, on) => {
        const host = fakeHost(on, { tokens: 30_000 });

        await $.session.start(SESSION);
        await $.prompt.submit(TYPED);
        await takeStep($, host, FIRST);
        spend(host, 0.01);
        await takeStep($, host, SECOND);
        host.context.tokens = 96_000;

        const early = await takeStep($, host, THIRD);

        await takeStep($, host, LATER);
        await takeStep($, host, SECOND);
        host.context.tokens = 200_000;

        const late = await takeStep($, host, LATER);

        expect(early).toContain('holds 96k tokens');
        expect(early).not.toContain('$');
        expect(late).toContain('for about $0.04 each time');
    });

    test('is dropped when the model changes', async ($, on) => {
        const host = fakeHost(on, { tokens: 30_000 });

        await $.session.start(SESSION);
        await $.prompt.submit(TYPED);
        await takeStep($, host, FIRST);
        await takeStep($, host, SECOND);
        await takeStep($, host, THIRD);
        host.ledger.model = 'claude-fable-5-2';
        host.context.tokens = 110_000;

        const reminder = await takeStep($, host, LATER);

        expect(reminder).toContain('holds 110k tokens');
        expect(reminder).not.toContain('$');
    });

    test('is not taken from a model without a known price', async ($, on) => {
        const host = fakeHost(on, { tokens: 30_000 });

        host.ledger.cost = { usd: 0, hasUnknownPrice: true };
        await $.session.start(SESSION);
        await $.prompt.submit(TYPED);
        await takeStep($, host, FIRST);
        await takeStep($, host, SECOND);
        host.context.tokens = 96_000;

        const reminder = await takeStep($, host, THIRD);

        expect(reminder).not.toContain('$');
    });

    test('asks for details only until it is known', async ($, on) => {
        const host = fakeHost(on, { tokens: 30_000 });

        await $.session.start(SESSION);
        await $.prompt.submit(TYPED);
        await takeStep($, host, FIRST);
        await takeStep($, host, SECOND);
        await takeStep($, host, THIRD);
        host.ledger.breakdowns.length = 0;
        await takeStep($, host, LATER);

        expect(host.ledger.breakdowns).toEqual(['none']);
    });
});
