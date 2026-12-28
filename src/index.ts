import type { On, PluginOptions } from 'claude-code';

import { readSettings } from './core/settings';
import { registerCounts } from './mod/counts';
import { registerHooks } from './mod/hooks';
import { registerTools } from './mod/tools';

export function register(on: On, options: PluginOptions): void {
    const settings = readSettings(options);

    registerTools(on, settings);
    registerHooks(on, settings);
    registerCounts(on);
}
