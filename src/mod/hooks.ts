import type { EngineInterface, On, PromptSubmitInput } from 'claude-code';

import { readContent, readFields, readText } from '../core/input';
import type { Settings } from '../core/settings';
import { isOwnTool } from '../core/tool_names';
import type { AnsweredCall } from '../core/usage/call_key';
import { clearAction, runAction, startQueuedAction } from './actions';
import { findNewWorkHint, findNudge, readContext } from './context';
import { countRefetches } from './counts';
import { runUnawaited } from './errors';
import { logAgentTask } from './memory';
import {
    recordDialog,
    recordPrompt,
    recordRefusal,
    startsTurn,
} from './recording';
import { markUsed } from './tool_loading';

interface BatchCall {
    readonly tool_name: string;
    readonly tool_input: unknown;
    readonly tool_response?: unknown;
}

function addContext(
    prompt: PromptSubmitInput,
    hint: string,
): PromptSubmitInput {
    return { ...prompt, context: [...(prompt.context ?? []), hint] };
}

function readCall(call: BatchCall): AnsweredCall {
    return {
        tool: call.tool_name,
        input: readFields(call.tool_input),
        answer: readContent(call.tool_response),
    };
}

async function followStep(
    $: EngineInterface,
    calls: readonly BatchCall[],
    settings: Settings,
): Promise<string | null> {
    if (calls.some((call) => isOwnTool(call.tool_name))) {
        return null;
    }

    const reading = await readContext($);

    countRefetches($, reading.session, () => calls.map((one) => readCall(one)));

    return findNudge($, reading, settings);
}

function registerTurnHooks(on: On, settings: Settings): void {
    on('classic.PostToolBatch', async ($, e, next) => {
        markUsed(
            $,
            e.tool_calls.map((call) => call.tool_name),
        );

        if (e.agent_id != null) {
            return next(e);
        }

        const [answer, nudge] = await Promise.all([
            next(e),
            followStep($, e.tool_calls, settings),
        ]);

        if (nudge === null) {
            return answer;
        }

        return {
            ...answer,
            additionalContext: [...(answer.additionalContext ?? []), nudge],
        };
    }).catch((_api, e, next) => next(e));

    on('turn.start', { agentId: /./u }, ($, e, next) => {
        const task = readText(e.text);

        if (e.agentId != null && task !== null) {
            runUnawaited($, logAgentTask($, e.agentId, task));
        }

        return next(e);
    }).catch((_api, e, next) => next(e));

    on(
        'turn.complete',
        { reason: ['aborted', 'refusal', 'error'] },
        (_api, e, next) => {
            if (e.agentId == null) {
                clearAction();
            }

            return next(e);
        },
    );

    on('session.state', { status: 'idle' }, async ($, e, next) => {
        const started = await startQueuedAction($);

        if (started !== null) {
            runUnawaited($, runAction($, started.action));
        }

        return next(e);
    });
}

function registerUserHooks(on: On): void {
    on(
        'prompt.submit',
        { origin: { kind: /^(?:composer|bridge|sdk)$/u } },
        async ($, e, next) => {
            if (e.isMeta === true) {
                return next(e);
            }

            clearAction();

            const hint = startsTurn(e) ? await findNewWorkHint($) : null;
            const prompt = hint === null ? e : addContext(e, hint);
            const entered = await next(prompt);

            if (entered.drop == null) {
                runUnawaited($, recordPrompt($, e, entered.text));
            }

            return entered;
        },
    ).catch((_api, e, next) => next(e));

    on('tool.call', { tool: 'AskUserQuestion' }, async ($, e, next) => {
        const answer = await next(e);

        if (e.agentId == null && answer.isError !== true) {
            runUnawaited($, recordDialog($, answer.result));
        }

        return answer;
    }).catch((_api, e, next) => next(e));

    on(
        'session.append',
        {
            door: 'tool-result',
            message: {
                content: {
                    is_error: true,
                    content: [/the user said:/u, { text: /the user said:/u }],
                },
            },
        },
        ($, e, next) => {
            if (e.agentId == null && e.origin.kind === 'tool') {
                const { tool } = e.origin;
                const text = readContent(e.message.content);

                runUnawaited($, recordRefusal($, { tool, text }));
            }

            return next(e);
        },
    ).catch((_api, e, next) => next(e));
}

export function registerHooks(on: On, settings: Settings): void {
    registerTurnHooks(on, settings);
    registerUserHooks(on);
}
