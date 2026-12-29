# Totals and p values for the CSV that evals/rows.sh prints.
# Usage: jq -R -s -r -f evals/compare.jq evals/data/2026-12-28-memory.csv

def log_choose($n; $k): ($n + 1 | lgamma) - ($k + 1 | lgamma) - ($n - $k + 1 | lgamma);

# Two-sided Fisher exact test for $a of $n against $b of $m.
def fisher($a; $n; $b; $m):
  ($a + $b) as $k
  | def chance($x): log_choose($n; $x) + log_choose($m; $k - $x) - log_choose($n + $m; $k) | exp;
  chance($a) as $seen
  | [range([0, $k - $m] | max; ([$k, $n] | min) + 1) | chance(.) | select(. <= $seen * 1.0000001)]
  | add;

def median: sort | (.[(length - 1) / 2 | floor] + .[length / 2 | floor]) / 2;
def rounded($places): . * pow(10; $places) | round / pow(10; $places);

split("\n") | map(select(. != "") | split(","))
| .[0] as $names
| ($names | index("error") + 1) as $first_check
| ($names[$first_check:]) as $checks
| [.[1:][]
    | [$names, .] | transpose | map({(.[0]): .[1]}) | add
    | . as $run
    | .perfect = all($checks[]; $run[.] == "1")
    | .open = (.["lists-what-is-open"] == "1")] as $runs
| {
    hook: [$runs[] | select(.version == "hook")],
    mod: [$runs[] | select(.version == "mod")],
    stock: [$runs[] | select(.version == "stock")],
    "stock beside hook": [$runs[] | select(.version == "stock" and .beside == "hook")],
    "stock beside mod": [$runs[] | select(.version == "stock" and .beside == "mod")]
  } as $groups
| def count($group; $field): [$groups[$group][] | select(.[$field])] | length;
  def size($group): $groups[$group] | length;
  def p($field; $a; $b):
    fisher(count($a; $field); size($a); count($b; $field); size($b)) | rounded(4);
  "| | Runs | Perfect | lists-what-is-open | Cost per run | Median time | Compactions | Text put back |",
  "| --- | --- | --- | --- | --- | --- | --- | --- |",
  ($groups | to_entries[] | select(.value | length > 0)
    | .value as $r
    | "| \(.key) | \($r | length) | \(count(.key; "perfect")) | \(count(.key; "open")) | "
      + "$\($r | map(.cost | tonumber) | add / length | rounded(3)) | "
      + "\($r | map(.seconds | tonumber) | median) s | "
      + "\($r | map(.compactions | tonumber) | add) | \($r | map(.put_back | tonumber) | add) |"),
  "",
  "| Compared | p, perfect | p, lists-what-is-open |",
  "| --- | --- | --- |",
  (["hook", "stock"], ["mod", "stock"], ["hook", "mod"],
   ["hook", "stock beside hook"], ["mod", "stock beside mod"],
   ["stock beside hook", "stock beside mod"]
    | select(size(.[0]) > 0 and size(.[1]) > 0)
    | "| \(.[0]) against \(.[1]) | \(p("perfect"; .[0]; .[1])) | \(p("open"; .[0]; .[1])) |"),
  "",
  "Failed checks:",
  ("hook", "mod", "stock" | . as $g
    | "- \($g): " + ([$checks[] | . as $c
        | ([$groups[$g][] | select(.[$c] != "1")] | length) as $n
        | select($n > 0) | "\($c) \($n)"] | join(", "))),
  "",
  "Cost of all runs: $\($runs | map(.cost | tonumber) | add | rounded(2)). Runs with an error: \([$runs[] | select(.error != "")] | length)."
