import type { On, PluginOptions } from 'claude-code';

import { readSettings } from './core/settings';
import { registerLedger } from './mod/ledger';
import { registerRelief } from './mod/relief';
import { registerTools } from './mod/tools';
import { registerWatch } from './mod/watch';

export function register(on: On, options: PluginOptions): void {
    const settings = readSettings(options);

    registerTools(on, settings);
    registerLedger(on);
    registerWatch(on, settings);
    registerRelief(on, settings);
}
