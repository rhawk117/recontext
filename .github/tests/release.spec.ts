import { join } from 'node:path';

import { afterEach, describe, expect, test } from 'vitest';

import { createGitFixture, runGit } from './support/git_fixture.ts';
import type { GitFixture } from './support/git_fixture.ts';
import { createWorkspace, runScript } from './support/script_harness.ts';
import type { ScriptResult, Workspace } from './support/script_harness.ts';

const SCRIPT = '.github/scripts/release.sh';
const CURRENT_TAG = 'v1.2.3';
const NEXT_TAG = 'v1.2.4';

const FAKE_BUN = `#!/usr/bin/env bash
if [[ "$1 $2" == "pm version" ]]; then
  jq '.version = "1.2.4"' package.json > package.json.tmp
  mv package.json.tmp package.json
fi
`;

const FAKE_GH = `#!/usr/bin/env bash
printf '%s\\n' "$*" >> "$GH_LOG"
if [[ "$1 $2" == "release view" ]]; then
  exit "$FAKE_GH_VIEW_EXIT"
fi
`;

interface Scenario {
    readonly fixture: GitFixture;
    readonly bin: Workspace;
}

interface ScenarioOptions {
    readonly pluginVersion: string;
    readonly isTagged: boolean;
}

const HEALTHY: ScenarioOptions = { pluginVersion: '1.2.3', isTagged: true };

const scenarios: Scenario[] = [];

afterEach(() => {
    for (const { fixture, bin } of scenarios.splice(0)) {
        fixture.remove();
        bin.remove();
    }
});

function createScenario(options: ScenarioOptions): Scenario {
    const fixture = createGitFixture({
        copied: ['scripts/log.sh'],
        written: new Map([
            ['package.json', '{"version": "1.2.3"}\n'],
            [
                '.claude-plugin/plugin.json',
                `{"version": "${options.pluginVersion}"}\n`,
            ],
            ['bun.lock', '{}\n'],
        ]),
    });
    const bin = createWorkspace('release-bin-');
    const scenario = { fixture, bin };

    scenarios.push(scenario);
    bin.writeExecutable('bun', FAKE_BUN);
    bin.writeExecutable('gh', FAKE_GH);

    if (options.isTagged) {
        runGit(fixture.directory, ['tag', CURRENT_TAG]);
        runGit(fixture.directory, ['push', '--quiet', 'origin', CURRENT_TAG]);
    }

    return scenario;
}

function runRelease(
    { fixture, bin }: Scenario,
    overrides: Readonly<Record<string, string>>,
): ScriptResult {
    const variables = Object.entries({
        GITHUB_EVENT_NAME: 'workflow_dispatch',
        GITHUB_REF: 'refs/heads/main',
        REPOSITORY_IS_FORK: 'false',
        VERSION_BUMP: 'patch',
        FAKE_GH_VIEW_EXIT: '1',
        GH_LOG: bin.path('gh.log'),
        GIT_DIR: join(fixture.directory, '.git'),
        GIT_WORK_TREE: fixture.directory,
        ...overrides,
    });
    const env = new Map(variables);

    return runScript({
        script: SCRIPT,
        env,
        stdin: '',
        binDirectory: bin.directory,
    });
}

function originState({ fixture }: Scenario): string {
    return runGit(fixture.originDirectory, ['for-each-ref']);
}

function originFile({ fixture }: Scenario, file: string): unknown {
    const text = runGit(fixture.originDirectory, ['show', `main:${file}`]);

    return JSON.parse(text);
}

describe('release.sh', { tags: ['scripts', 'slow'] }, () => {
    const refusals = [
        {
            name: 'an event other than workflow_dispatch',
            options: HEALTHY,
            overrides: { GITHUB_EVENT_NAME: 'push' },
        },
        {
            name: 'a branch other than main',
            options: HEALTHY,
            overrides: { GITHUB_REF: 'refs/heads/topic' },
        },
        {
            name: 'a fork',
            options: HEALTHY,
            overrides: { REPOSITORY_IS_FORK: 'true' },
        },
        {
            name: 'an unknown bump',
            options: HEALTHY,
            overrides: { VERSION_BUMP: 'huge' },
        },
        {
            name: 'a manifest version that differs from package.json',
            options: { ...HEALTHY, pluginVersion: '0.0.1' },
            overrides: {},
        },
        {
            name: 'a missing tag for the current version',
            options: { ...HEALTHY, isTagged: false },
            overrides: {},
        },
    ];

    test.each(refusals)(
        'pushes nothing for $name',
        ({ options, overrides }) => {
            const scenario = createScenario(options);
            const before = originState(scenario);
            const { exitCode } = runRelease(scenario, overrides);

            expect({ exitCode, origin: originState(scenario) }).toEqual({
                exitCode: 1,
                origin: before,
            });
        },
    );

    test('pushes one release commit, its tag and both bumped versions', () => {
        const scenario = createScenario(HEALTHY);
        const { exitCode } = runRelease(scenario, {});
        const origin = scenario.fixture.originDirectory;

        expect({
            exitCode,
            subjects: runGit(origin, ['log', '--format=%s', NEXT_TAG]),
            head: runGit(origin, ['rev-parse', 'main']),
            package: originFile(scenario, 'package.json'),
            plugin: originFile(scenario, '.claude-plugin/plugin.json'),
        }).toEqual({
            exitCode: 0,
            subjects: `release: ${NEXT_TAG}\nfixture\n`,
            head: runGit(origin, ['rev-parse', `${NEXT_TAG}^{commit}`]),
            package: { version: '1.2.4' },
            plugin: { version: '1.2.4' },
        });
    });

    test('creates the GitHub release from the pushed tag', () => {
        const scenario = createScenario(HEALTHY);

        runRelease(scenario, {});

        expect(scenario.bin.read('gh.log')).toBe(
            [
                `release view ${NEXT_TAG}`,
                `release create ${NEXT_TAG} --title Release ${NEXT_TAG} --generate-notes --verify-tag`,
                '',
            ].join('\n'),
        );
    });

    test('recover changes nothing when the release already exists', () => {
        const scenario = createScenario(HEALTHY);
        const before = originState(scenario);
        const { exitCode } = runRelease(scenario, {
            VERSION_BUMP: 'recover',
            FAKE_GH_VIEW_EXIT: '0',
        });

        expect({
            exitCode,
            origin: originState(scenario),
            calls: scenario.bin.read('gh.log'),
        }).toEqual({
            exitCode: 0,
            origin: before,
            calls: `release view ${CURRENT_TAG}\n`,
        });
    });
});
