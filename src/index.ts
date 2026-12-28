import type { On, PluginOptions } from 'claude-code';

import { readSettings } from './core/settings';
import { registerNudge } from './mod/nudge';
import { registerRelief } from './mod/relief';
import { registerTools } from './mod/tools';
import { registerWords } from './mod/words';

export function register(on: On, options: PluginOptions): void {
    const settings = readSettings(options);

    registerTools(on, settings);
    registerWords(on);
    registerNudge(on, settings);
    registerRelief(on, settings);
}
