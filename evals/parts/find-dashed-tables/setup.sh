#!/usr/bin/env bash
set -euo pipefail

commit=d6aef3ee92b5dd4faf7e6f68ab02812c483a284b

curl --fail --silent --show-error --location "https://codeload.github.com/tobymao/sqlglot/tar.gz/$commit" |
  tar -xz --strip-components 1
