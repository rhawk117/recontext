import type { On, PluginOptions } from 'claude-code';

import { readSettings } from './core/settings';
import { registerCompaction } from './mod/compaction';
import { registerCounts } from './mod/counts';
import { registerHooks } from './mod/hooks';
import { registerTools } from './mod/tools';

export function register(on: On, options: PluginOptions): void {
    const settings = readSettings(options);

    registerTools(on, settings);
    registerHooks(on, settings);
    registerCompaction(on, settings);
    registerCounts(on);
}
