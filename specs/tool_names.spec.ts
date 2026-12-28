import { test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';

import {
    CHECKPOINT_TOOL,
    COMPACT_TOOL,
    isOwnTool,
    TRIM_TOOL,
} from '../src/core/tool_names.ts';

describe('isOwnTool', { tags: ['core', 'unit'] }, () => {
    test('knows its own tools from any other', () => {
        const tools = [CHECKPOINT_TOOL, TRIM_TOOL, COMPACT_TOOL, 'Bash'];
        const answers = tools.map((tool) => isOwnTool(tool));

        expect(answers).toEqual([true, true, true, false]);
    });
});
