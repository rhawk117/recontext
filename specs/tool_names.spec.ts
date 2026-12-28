import { test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import {
    CHECKPOINT_TOOL,
    COMPACT_TOOL,
    isOwnTool,
    isSavingTool,
} from '../src/core/tool_names.ts';

const OTHER_OWN_TOOL = 'mcp__recontext__other';
const TOOLS = [CHECKPOINT_TOOL, OTHER_OWN_TOOL, COMPACT_TOOL, 'Bash'];

describe('tool names', { tags: ['core', 'unit'] }, () => {
    test('knows its own tools from any other', () => {
        const answers = TOOLS.map((tool) => isOwnTool(tool));

        expect(answers).toEqual([true, true, true, false]);
    });

    test('knows which tools save a checkpoint', () => {
        const answers = TOOLS.map((tool) => isSavingTool(tool));

        expect(answers).toEqual([true, false, true, false]);
    });
});
