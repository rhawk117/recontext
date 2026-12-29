import { test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import { CLEAR_TOOL, isOwnTool } from '../src/core/tool_names.ts';

describe('tool names', { tags: ['core', 'unit'] }, () => {
    test('knows its own tools from any other', () => {
        const tools = [CLEAR_TOOL, 'mcp__recontext__other', 'Bash'];

        expect(tools.map((tool) => isOwnTool(tool))).toEqual([
            true,
            true,
            false,
        ]);
    });
});
