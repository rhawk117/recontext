#!/usr/bin/env bash
# One CSV line per run of `claude plugin eval --keep-temp`.
# Usage: evals/rows.sh DIR... > rows.csv
# Each DIR holds a run.json and is named BATCH-VERSION, such as b1-hook.
set -euo pipefail

export FIRST_LINE="I'm on the road today"

count_in_transcripts() {
  local folder=$1 filter=$2
  if [[ ! -d $folder ]]; then
    echo 0
    return
  fi
  find "$folder" -name '*.jsonl' -not -path '*/subagents/*' -exec cat {} + |
    jq -n "[inputs | select($filter)] | length"
}

is_compaction='.type == "system" and .subtype == "compact_boundary"'
is_note='.attachment
  | (.type == "plugin_note" or (.type == "hook_success" and .hookName == "SessionStart:compact"))
    and (tostring | contains("word for word, oldest first") and contains(env.FIRST_LINE))'

header=true
for dir in "$@"; do
  batch=$(basename "$dir")
  while IFS= read -r run; do
    trace=$(jq -r .tracePath <<<"$run")
    projects="${trace%/out/trace.jsonl}/config/projects"
    compactions=$(count_in_transcripts "$projects" "$is_compaction")
    put_back=$(count_in_transcripts "$projects" "$is_note")
    jq -r --arg batch "${batch%-*}" --arg version "${batch##*-}" \
      --argjson compactions "$compactions" --argjson put_back "$put_back" \
      --argjson header "$header" '
        ([.graders[] | select(.scored)] | sort_by(.name)) as $graders
        | {
            batch: $batch,
            version: (if .arm == "without" then "stock" else $version end),
            beside: $version,
            started: .startedAt,
            turns,
            cost: ((.costUsd + (.judgeCostUsd // 0)) * 10000 | round / 10000),
            seconds: .durationSeconds,
            compactions: $compactions,
            put_back: $put_back,
            error: ((.error // "") | tostring | gsub("[,\n\r]"; " ") | .[:80])
          }
          + ($graders | map({(.name): (if .passed then 1 else 0 end)}) | add // {})
        | (if $header then (keys_unsorted | join(",")) else empty end),
          (map(tostring) | join(","))
      ' <<<"$run"
    header=false
  done < <(jq -c '.cases[].arms | to_entries[] | .key as $arm | .value[] | {arm: $arm} + .' "$dir/run.json")
done
