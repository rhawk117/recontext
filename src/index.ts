import type { On, PluginOptions } from 'claude-code';

import { readSettings } from './core/settings';
import { registerCompaction } from './mod/compaction';
import { registerCounts } from './mod/counts';
import { registerHooks } from './mod/hooks';
import { registerToolLoading } from './mod/tool_loading';
import { registerTools } from './mod/tools';

export function register(on: On, options: PluginOptions): void {
    const settings = readSettings(options);

    registerTools(on);
    registerHooks(on, settings);
    registerCompaction(on);
    registerToolLoading(on, settings);
    registerCounts(on, settings);
}
