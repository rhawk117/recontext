import type { EngineInterface, On, PromptSubmitInput } from 'claude-code';

import { readContent, readText } from '../core/input';
import type { Settings } from '../core/settings';
import { isOwnTool } from '../core/tool_names';
import { clearAction, noteWork, runAction, startQueuedAction } from './actions';
import { findNewWorkHint, findNudge, readContext } from './context';
import { runUnawaited } from './errors';
import { logAgentTask } from './memory';
import {
    recordDialog,
    recordPrompt,
    recordRefusal,
    startsTurn,
} from './recording';
import { markUsed } from './tool_loading';

function addContext(
    prompt: PromptSubmitInput,
    hint: string,
): PromptSubmitInput {
    return { ...prompt, context: [...(prompt.context ?? []), hint] };
}

async function followStep(
    $: EngineInterface,
    tools: readonly string[],
    settings: Settings,
): Promise<string | null> {
    if (tools.some((tool) => isOwnTool(tool))) {
        return null;
    }

    noteWork();

    return findNudge(await readContext($), settings);
}

function registerTurnHooks(on: On, settings: Settings): void {
    on('classic.PostToolBatch', async ($, e, next) => {
        const tools = e.tool_calls.map((call) => call.tool_name);

        markUsed($, tools);

        if (e.agent_id != null) {
            return next(e);
        }

        const [answer, nudge] = await Promise.all([
            next(e),
            followStep($, tools, settings),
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
        const task = await startQueuedAction($);

        if (task !== null) {
            runUnawaited($, runAction($, task));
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
