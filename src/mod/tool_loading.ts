import type { EngineInterface, On } from 'claude-code';

import type { Settings } from '../core/settings';
import {
    ANY_TOOL,
    isIdle,
    isUnknown,
    markTools,
    readToolUse,
} from '../core/usage/tool_use';
import type { HeldTool, ToolUse } from '../core/usage/tool_use';
import { runUnawaited } from './errors';
import { changeStored } from './stored';

const STORE_KEY = 'toolUse';

const HOLDABLE_TOOLS: ReadonlySet<string> = new Set([
    'Artifact',
    'CronCreate',
    'CronDelete',
    'CronList',
    'EnterPlanMode',
    'EnterWorktree',
    'ExitWorktree',
    'ListAgents',
    'ListMcpResourcesTool',
    'LSP',
    'McpEvents',
    'Monitor',
    'NotebookEdit',
    'PushNotification',
    'ReadMcpResourceTool',
    'RemoteTrigger',
    'ReportFindings',
    'ScheduleWakeup',
    'SendMessage',
    'ShareOnboardingGuide',
    'TaskCreate',
    'TaskGet',
    'TaskList',
    'TaskStop',
    'TaskUpdate',
    'TodoWrite',
    'WebFetch',
    'WebSearch',
    'Workflow',
]);

let startedAt = 0;
let toolUse: ToolUse = {};

const markedNow = new Set<string>();
const heldNow = new Set<string>();

export async function loadToolUse($: EngineInterface): Promise<void> {
    const [now, stored] = await Promise.all([
        $.clock.now(),
        $.store.get(STORE_KEY),
    ]);

    startedAt = now;
    toolUse = readToolUse(stored);
}

function mark($: EngineInterface, tools: readonly string[]): void {
    const fresh = tools.filter((tool) => !markedNow.has(tool));

    if (fresh.length === 0) {
        return;
    }

    for (const tool of fresh) {
        markedNow.add(tool);
    }

    const saving = changeStored($, {
        key: STORE_KEY,
        change: (stored) =>
            markTools(readToolUse(stored), { tools: fresh, at: startedAt }),
    });

    runUnawaited($, saving);
}

export function markUsed($: EngineInterface, tools: readonly string[]): void {
    const holdable = tools.filter((tool) => HOLDABLE_TOOLS.has(tool));

    mark($, [ANY_TOOL, ...holdable]);
}

export async function listHeldTools(
    $: EngineInterface,
): Promise<readonly HeldTool[]> {
    if (heldNow.size === 0) {
        return [];
    }

    const { context } = await $.session.usage({ breakdown: 'summary' });
    const deferred = context.breakdown?.deferredBuiltinTools ?? [];
    const sizes = new Map(deferred.map(({ name, tokens }) => [name, tokens]));

    return [...heldNow].map((name) => ({ name, tokens: sizes.get(name) ?? 0 }));
}

export function registerToolLoading(on: On, { unusedDays }: Settings): void {
    on(
        'tool.describe',
        { provider: { plugin: 'engine' } },
        async ($, e, next) => {
            const described = await next(e);
            const isDeferred = described.isDeferred ?? e.isDeferred === true;

            if (isDeferred || !HOLDABLE_TOOLS.has(e.tool)) {
                return described;
            }

            if (isUnknown(toolUse, e.tool)) {
                mark($, [e.tool]);
            }

            if (!isIdle(toolUse, { tool: e.tool, unusedDays })) {
                return described;
            }

            heldNow.add(e.tool);

            return { ...described, isDeferred: true };
        },
    ).catch((_api, e, next) => next(e));
}
