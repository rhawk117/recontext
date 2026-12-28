import { fileURLToPath } from 'node:url';

import {
    configureGlobal,
    installGlobalPlugin,
    interruptAfterTimeLimit,
} from 'fast-check';
import { configDefaults, defineConfig } from 'vitest/config';

type TierName = 'smoke' | 'standard' | 'deep';

interface PropertyTier {
    readonly numRuns: number;
    readonly timeLimitMs: number;
}

const TIERS: Readonly<Record<TierName, PropertyTier>> = {
    smoke: { numRuns: 25, timeLimitMs: 2000 },
    standard: { numRuns: 200, timeLimitMs: 10_000 },
    deep: { numRuns: 5000, timeLimitMs: 120_000 },
};

const TEST_TAGS = [
    { name: 'core', description: 'Plain logic in src/core.' },
    { name: 'scripts', description: 'CI scripts and Claude Code hooks.' },
    { name: 'unit', description: 'Example-based tests.' },
    { name: 'property', description: 'fast-check properties, sized by tier.' },
    { name: 'slow', description: 'Skipped by the smoke tier.' },
] as const;

type TestTagName = (typeof TEST_TAGS)[number]['name'];

declare module 'vitest' {
    interface TestTags {
        tags: TestTagName;
    }
}

class UnknownTierError extends Error {
    override readonly name = 'UnknownTierError';
}

class InvalidSeedError extends Error {
    override readonly name = 'InvalidSeedError';
}

function readSeed(requested: string | null): number | null {
    if (requested === null || requested === '') {
        return null;
    }

    const seed = Number(requested);

    if (!Number.isSafeInteger(seed)) {
        throw new InvalidSeedError(
            `MOD_SEED must be an integer, got "${requested}"`,
        );
    }

    return seed;
}

function isTierName(value: string): value is TierName {
    return Object.hasOwn(TIERS, value);
}

function readTier(requested: string): PropertyTier {
    if (!isTierName(requested)) {
        const known = Object.keys(TIERS).join(', ');

        throw new UnknownTierError(
            `MOD_TIER must be one of ${known}, got "${requested}"`,
        );
    }

    return TIERS[requested];
}

const tier = readTier(process.env['MOD_TIER'] ?? 'standard');
const seed = readSeed(process.env['MOD_SEED'] ?? null);
const thisFile = fileURLToPath(import.meta.url);

const timeLimit = interruptAfterTimeLimit(tier.timeLimitMs, {
    failOnInterrupt: true,
});

configureGlobal(
    seed === null ? { numRuns: tier.numRuns } : { numRuns: tier.numRuns, seed },
);
installGlobalPlugin(timeLimit);

export default defineConfig({
    test: {
        tags: [...TEST_TAGS],
        strictTags: true,
        testTimeout: tier.timeLimitMs * 2,
        setupFiles: [thisFile],
        include: ['**/*.spec.ts'],
        exclude: [...configDefaults.exclude, '.stryker-tmp/**'],
    },
});
