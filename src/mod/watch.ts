import type { On } from 'claude-code';

import type { Settings } from '../core/settings';
import { refreshLimit } from './gauge';
import { findHint, findNudge } from './nudge';
import { recordCall, recordPrompt } from './record';
import { recordTask, writePending } from './state';

export function registerWatch(on: On, settings: Settings): void {
    on('prompt.submit', async ($, e, next) => {
        const hint = await findHint($, e);
        const context = [
            ...(e.context ?? []),
            ...(hint === null ? [] : [hint]),
        ];
        const entered = await next(
            context.length === 0 ? e : { ...e, context },
        );

        if (entered.drop == null) {
            await recordPrompt($, e, entered.text);
        }

        return entered;
    }).catch((_api, e, next) => next(e));

    on('turn.start', async ($, e, next) => {
        if (e.agentId == null) {
            await writePending($, null);
            await refreshLimit($);
        } else {
            const at = await $.clock.now();

            await recordTask($, e.agentId, { at, text: e.text });
        }

        return next(e);
    }).catch((_api, e, next) => next(e));

    on('tool.call', async ($, e, next) => {
        const answer = await next(e);

        if (e.agentId != null) {
            return answer;
        }

        await recordCall($, e, answer);

        if (answer.deny != null) {
            return answer;
        }

        const nudge = await findNudge($, settings);

        return nudge === null
            ? answer
            : { ...answer, context: [...(answer.context ?? []), nudge] };
    }).catch((_api, e, next) => next(e));
}
