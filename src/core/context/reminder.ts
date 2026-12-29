import { CLEAR_TOOL } from '../tool_names';
import type { Occasion } from './growth';
import { priceReading, priceRestart } from './price';
import type { Price, Restart } from './price';

export interface Situation {
    readonly occasion: Occasion;
    readonly tokens: number;
    readonly startTokens: number;
    readonly messageCharacters: number;
    readonly price: Price | null;
    readonly ttl: string;
}

const CHARACTERS_PER_TOKEN = 4;
const NOTE_TOKENS = 1000;
const SUMMARY_TOKENS = 6000;
const COMPACTED_SHARE = 0.2;
const MOST_COMPACTED_TOKENS = 35_000;
const THOUSAND = 1000;
const CENTS = 2;
const SMALLEST_PRICE = 0.01;

const TIMING: Readonly<Record<Occasion, string>> = {
    step: '**When this piece of work is finished and checked, and the next one needs little of what is in your context, clear before you start it.** In the middle of a piece of work, or when little is left to do, carry on.',
    request: [
        '**Before you start, decide whether this request is separate from the work so far.**',
        '',
        '- **Separate** (another goal, and it needs little of what is in your context): clear first, then end your turn with one short line. You are resumed to do it.',
        '- **It builds on the work so far:** start on it now.',
    ].join('\n'),
};

function renderTokens(tokens: number): string {
    return `${Math.round(tokens / THOUSAND)}k`;
}

function renderDollars(dollars: number): string {
    if (dollars < SMALLEST_PRICE) {
        return 'less than $0.01';
    }

    return `about $${dollars.toFixed(CENTS)}`;
}

function describeReading({ tokens, price }: Situation): string {
    const size = `Your context holds ${renderTokens(tokens)} tokens, and every request reads all of it again`;

    if (price === null) {
        return `${size}.`;
    }

    return `${size}, for ${renderDollars(priceReading(tokens, price))} each time.`;
}

function describeCost({ tokens, price }: Situation, restart: Restart): string {
    if (price === null) {
        return '';
    }

    const dollars = priceReading(tokens, price) + priceRestart(restart, price);

    return ` It costs the user ${renderDollars(dollars)}.`;
}

export function composeReminder(situation: Situation): string {
    const { occasion, tokens, startTokens, messageCharacters, ttl } = situation;
    const words = messageCharacters / CHARACTERS_PER_TOKEN;
    const leftover = Math.min(tokens * COMPACTED_SHARE, MOST_COMPACTED_TOKENS);
    const cleared = {
        tokens: startTokens + words + NOTE_TOKENS,
        written: NOTE_TOKENS,
        ttl,
    };
    const compacted = {
        tokens: startTokens + leftover,
        written: SUMMARY_TOKENS,
        ttl,
    };

    return [
        '<context_reminder>',
        `${describeReading(situation)} There is room to go on, so nothing has to be cut short.`,
        '',
        `- **Clear it yourself:** call ${CLEAR_TOOL} with a note you write. You restart at about ${renderTokens(cleared.tokens)} tokens with your note and the user's own messages.${describeCost(situation, cleared)}`,
        `- **Leave it:** Claude Code compacts the conversation when the context is full. You restart at about ${renderTokens(compacted.tokens)} tokens with a summary you do not control.${describeCost(situation, compacted)}`,
        '',
        TIMING[occasion],
        '</context_reminder>',
    ].join('\n');
}
