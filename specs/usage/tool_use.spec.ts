import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import {
    ANY_TOOL,
    isIdle,
    isUnknown,
    markTools,
    readToolUse,
    renderHeldTools,
} from '../../src/core/usage/tool_use.ts';

const DAY = 86_400_000;
const LAST_STEP = 100 * DAY;

describe('isIdle', { tags: ['core', 'property'] }, () => {
    test.prop([
        fc.integer({ min: 1, max: 60 }),
        fc.integer({ min: 0, max: 90 }),
    ])(
        'holds back exactly what has gone unused for that many days',
        (unusedDays, age) => {
            const use = {
                [ANY_TOOL]: LAST_STEP,
                Workflow: LAST_STEP - age * DAY,
            };

            expect(isIdle(use, { tool: 'Workflow', unusedDays })).toBe(
                age >= unusedDays,
            );
        },
    );
});

describe('tool use', { tags: ['core', 'unit'] }, () => {
    test('never holds back a tool it has not seen before', () => {
        const use = { [ANY_TOOL]: LAST_STEP };

        expect(isIdle(use, { tool: 'Workflow', unusedDays: 1 })).toBe(false);
    });

    test('holds nothing back while it cannot see tools being used', () => {
        const use = { Workflow: 0 };

        expect(isIdle(use, { tool: 'Workflow', unusedDays: 1 })).toBe(false);
    });

    test('holds nothing back when turned off', () => {
        const use = { [ANY_TOOL]: LAST_STEP, Workflow: 0 };

        expect(isIdle(use, { tool: 'Workflow', unusedDays: 0 })).toBe(false);
    });

    test('asks for a first mark only once it can see tools being used', () => {
        const use = { [ANY_TOOL]: LAST_STEP, LSP: 0 };

        expect([
            isUnknown({}, 'Workflow'),
            isUnknown(use, 'Workflow'),
            isUnknown(use, 'LSP'),
        ]).toEqual([false, true, false]);
    });

    test('marks tools and keeps the other marks', () => {
        const use = { Workflow: 1, WebFetch: 2 };

        expect(markTools(use, { tools: ['WebFetch', 'LSP'], at: 9 })).toEqual({
            Workflow: 1,
            WebFetch: 9,
            LSP: 9,
        });
    });

    test('reads only marks that are whole numbers', () => {
        const stored = { Workflow: 5, LSP: 'x', WebFetch: null };

        expect(readToolUse(stored)).toEqual({ Workflow: 5 });
        expect(readToolUse(null)).toEqual({});
    });

    test('reports what is held back and what that saves', () => {
        const held = [
            { name: 'Workflow', tokens: 1800 },
            { name: 'ReportFindings', tokens: 400 },
        ];

        expect([
            renderHeldTools(held, 30),
            renderHeldTools([], 30),
            renderHeldTools([], 0),
        ]).toEqual([
            'Tools held back after 30 days without use: Workflow, ReportFindings (about 2200 tokens less in every request)',
            'Tools held back: none has gone unused for 30 days yet',
            'Tools held back: none, because unusedDays is 0',
        ]);
    });
});
