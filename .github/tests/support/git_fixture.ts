import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { createWorkspace, REPOSITORY_ROOT } from './script_harness.ts';

const GIT_IDENTITY = {
    GIT_AUTHOR_NAME: 'Fixture',
    GIT_AUTHOR_EMAIL: 'fixture@example.invalid',
    GIT_COMMITTER_NAME: 'Fixture',
    GIT_COMMITTER_EMAIL: 'fixture@example.invalid',
};

export interface GitFixture {
    readonly directory: string;
    readonly originDirectory: string;
    remove(): void;
}

class GitCommandError extends Error {
    override readonly name = 'GitCommandError';
}

export function runGit(directory: string, args: readonly string[]): string {
    const result = spawnSync('git', ['-C', directory, ...args], {
        encoding: 'utf8',
        env: { ...process.env, ...GIT_IDENTITY },
    });

    if (result.status !== 0) {
        throw new GitCommandError(
            `git ${args.join(' ')} failed: ${result.stderr}`,
        );
    }

    return result.stdout;
}

export function commitAll(directory: string, message: string): void {
    runGit(directory, ['add', '--all']);
    runGit(directory, ['commit', '--quiet', '--message', message]);
}

function copyFiles(directory: string, files: readonly string[]): void {
    for (const file of files) {
        const target = join(directory, file);
        const targetDirectory = dirname(target);

        mkdirSync(targetDirectory, { recursive: true });
        copyFileSync(join(REPOSITORY_ROOT, file), target);
    }
}

function writeFiles(
    directory: string,
    contents: ReadonlyMap<string, string>,
): void {
    for (const [file, text] of contents) {
        const target = join(directory, file);
        const targetDirectory = dirname(target);

        mkdirSync(targetDirectory, { recursive: true });
        writeFileSync(target, text);
    }
}

export interface GitFixtureContents {
    readonly copied: readonly string[];
    readonly written: ReadonlyMap<string, string>;
}

export function createGitFixture(contents: GitFixtureContents): GitFixture {
    const work = createWorkspace('git-fixture-');
    const origin = createWorkspace('git-origin-');
    const { directory } = work;
    const originDirectory = origin.directory;

    runGit(originDirectory, ['init', '--bare', '--initial-branch=main']);
    runGit(directory, ['init', '--initial-branch=main']);
    runGit(directory, ['config', 'commit.gpgsign', 'false']);
    runGit(directory, ['remote', 'add', 'origin', originDirectory]);
    copyFiles(directory, contents.copied);
    writeFiles(directory, contents.written);
    commitAll(directory, 'fixture');
    runGit(directory, ['push', '--quiet', 'origin', 'main']);

    function remove(): void {
        work.remove();
        origin.remove();
    }

    return { directory, originDirectory, remove };
}
