import { describe, expect, mock, test } from 'claude-code/testing';
import type { MockClock } from 'claude-code/testing';
import type { EventOf, On, SessionContextBreakdown } from 'claude-code';

const THIRTY_ONE_DAYS = 31 * 86_400_000;

const SESSION = {
    surface: 'terminal',
    isInteractive: true,
    cwd: '/work',
} as const;

const TOOL_USE = {
    'any tool': THIRTY_ONE_DAYS,
    Bash: 0,
    Workflow: 0,
    WebFetch: THIRTY_ONE_DAYS,
};

const BREAKDOWN: SessionContextBreakdown = {
    categories: [],
    totalTokens: 0,
    maxTokens: 100_000,
    rawMaxTokens: 100_000,
    autocompactSource: 'auto',
    percentage: 0,
    gridRows: [],
    model: 'claude',
    memoryFiles: [],
    mcpTools: [],
    agents: [],
    isAutoCompactEnabled: true,
    apiUsage: null,
    deferredBuiltinTools: [{ name: 'Workflow', tokens: 1800, isLoaded: false }],
};

interface Host {
    readonly clock: MockClock;
    readonly stored: readonly unknown[];
}

function describeInput(tool: string): EventOf['tool.describe'] {
    return {
        tool,
        description: 'What it does',
        provider: { plugin: 'engine', tier: 'core' },
    };
}

function fakeHost(on: On): Host {
    const stored: unknown[] = [];
    const clock = mock.clock(on, { now: THIRTY_ONE_DAYS });

    on('store.set', { key: 'toolUse' }, (_api, e, next) => {
        stored.push(e.value);

        return next(e);
    });
    mock.store(on, { toolUse: TOOL_USE });
    on('session.start', () => ({ cwd: '/work' }));
    on('session.usage', () => ({
        value: {
            startedAt: 0,
            context: {
                tokens: 0,
                window: 100_000,
                breakdown: BREAKDOWN,
            },
            rateLimits: [],
        },
    }));
    on('tool.register', (_api, e) => ({
        value: { tool: `mcp__recontext__${e.name}` },
    }));
    on('command.register', (_api, e) => ({ value: { command: e.name } }));
    on('tool.describe', (_api, e) => ({ description: e.description }));
    on('classic.PostToolBatch', () => ({}));

    return { clock, stored };
}

describe('tool loading', () => {
    test('holds back a built-in tool nobody used for a month', async ($, on) => {
        fakeHost(on);
        await $.session.start(SESSION);

        const answers = [
            await $.tool.describe(describeInput('Workflow')),
            await $.tool.describe(describeInput('WebFetch')),
            await $.tool.describe(describeInput('ReportFindings')),
            await $.tool.describe(describeInput('Bash')),
        ];

        expect(answers.map(({ isDeferred }) => isDeferred === true)).toEqual([
            true,
            false,
            false,
            false,
        ]);
    });

    test('starts counting a tool the day it first sees it', async ($, on) => {
        const host = fakeHost(on);

        await $.session.start(SESSION);
        await $.tool.describe(describeInput('LSP'));
        await host.clock.settle();

        expect(host.stored).toEqual([{ ...TOOL_USE, LSP: THIRTY_ONE_DAYS }]);
    });

    test('remembers a tool that a subagent used', async ($, on) => {
        const host = fakeHost(on);

        await $.session.start(SESSION);
        await $.classic.PostToolBatch({
            agent_id: 'agent-1',
            tool_calls: [
                { tool_name: 'Workflow', tool_input: {}, tool_use_id: 'one' },
                { tool_name: 'Bash', tool_input: {}, tool_use_id: 'two' },
            ],
        });
        await host.clock.settle();

        expect(host.stored).toEqual([
            { ...TOOL_USE, Workflow: THIRTY_ONE_DAYS },
        ]);
    });

    test('lists the held tools and what that saves', async ($, on) => {
        fakeHost(on);
        await $.session.start(SESSION);
        await $.tool.describe(describeInput('Workflow'));

        const { text } = await $.command.run({
            command: 'recontext',
            args: '',
            origin: { kind: 'composer' },
            presentation: { isFullscreen: false, columns: 80 },
        });

        expect(text).toContain(
            'Tools held back after 30 days without use: Workflow (about 1800 tokens less in every request)',
        );
    });
});
