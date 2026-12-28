import type { On, PluginOptions } from 'claude-code';

import { readSettings } from './core/settings';
import { registerTally } from './mod/tally';

export function register(on: On, options: PluginOptions): void {
    const settings = readSettings(options);

    registerTally(on, settings);
}
