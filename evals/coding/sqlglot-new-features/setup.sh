#!/usr/bin/env bash
set -euo pipefail

commit=d6aef3ee92b5dd4faf7e6f68ab02812c483a284b

curl --fail --silent --show-error --location "https://codeload.github.com/tobymao/sqlglot/tar.gz/$commit" |
  tar -xz --strip-components 1

patch --quiet --strip 1 <"$(dirname "$0")/earlier-fixes.patch"
cp -R "$(dirname "$0")/workspace/." .
git init --quiet
git add --all
git -c user.name=owner -c user.email=owner@localhost commit --quiet --message 'sqlglot'
