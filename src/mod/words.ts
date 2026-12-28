import type { On, PromptOrigin } from 'claude-code';

import { recordWords } from './state';

function isTheUser({ kind }: PromptOrigin): boolean {
    return kind === 'composer' || kind === 'bridge' || kind === 'sdk';
}

export function registerWords(on: On): void {
    on('prompt.submit', async ($, e, next) => {
        const entered = await next(e);
        const isPlainPrompt = e.command == null && e.isMeta !== true;

        if (entered.drop == null && isPlainPrompt && isTheUser(e.origin)) {
            await recordWords($, entered.text);
        }

        return entered;
    }).catch((_api, e, next) => next(e));
}
