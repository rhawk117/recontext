#!/usr/bin/env bash
set -euo pipefail

input=$(cat)
transcript=$(jq -r .transcript_path <<<"$input")
agent=$(jq -r '.agent_id // empty' <<<"$input")

if [[ -n $agent ]]; then
  transcript="${transcript%.jsonl}/subagents/agent-$agent.jsonl"
fi

jq --null-input --raw-input --raw-output --arg agent "$agent" \
  --from-file "${BASH_SOURCE[0]%/*}/put_back.jq" "$transcript"
