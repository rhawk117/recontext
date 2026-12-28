# Reads a transcript line by line and prints what the user said, oldest first.

# Claude gets a file path instead of the text above 10,000 UTF-16 units.
def limit: 10000;
def kept_at_each_end: 500;

def intro: "The conversation was just compacted, so earlier tool results are gone. What the summary kept from them still holds for everything you have not changed since. Read a file again before you edit it, or for a detail the summary lacks.";
def title: "What you were told before the compaction, word for word, oldest first. Earlier requests may already be done:";
def gap: "\n[The middle of this message is left out]\n";
def left_out: "[\(.) older messages left out]";

def units: length + ([explode[] | select(. > 65535)] | length);
def trimmed: sub("^\\s+"; "") | sub("\\s+$"; "");
def filled: strings | trimmed | select(. != "");
def plain: if type == "array" then map(select(.type == "text").text) | join("\n") else . // "" end;

# A message typed while Claude works is stored as an attachment.
def as_message:
  if .attachment.type? == "queued_command" then
    .attachment
    + {type: "user", uuid: (.attachment.source_uuid // .uuid), message: {content: .attachment.prompt}}
  else . end;

def is_command: test("^\\s*<command-(name|message)>");
def is_typed: .origin.kind == "human" or .promptSource == "sdk";
def is_unmarked: .origin == null and (.isMeta or .isCompactSummary | not);

def is_told:
  is_typed
  or if $agent == "" then is_unmarked and (.message.content | plain | is_command)
     else is_unmarked or .origin.kind == "coordinator" end;

def read_command:
  capture("<command-name>/?(?<name>[^<]*)</command-name>").name as $name
  | capture("<command-args>(?<args>[\\s\\S]*)</command-args>").args
  | "/\($name) \(filled)";

def read_prompt:
  select(is_told)
  | .message.content
  | plain
  | filled
  | select(startswith("[Request interrupted by user") | not)
  | if is_command then read_command else . end;

def read_pick($annotation):
  select(. != "[No preference]" and $annotation.unanswered == null)
  | if type == "array" then join(", ") else . end
  | filled;

def read_dialog:
  select(.afkTimeoutMs == null)
  | (.annotations // {}) as $annotations
  | [
      (.answers | to_entries[]
        | ($annotations[.key] // {}) as $annotation
        | [(.value | read_pick($annotation)), ($annotation.notes | filled)]
          as $parts
        | select($parts != [])
        | "You asked: \(.key)\nAnswer: \($parts | join(". Note: "))"),
      (.response | filled)
    ]
  | join("\n\n")
  | filled;

def read_refusal($tools):
  .message.content[]
  | select(.type == "tool_result")
  | $tools[.tool_use_id] as $tool
  | .content
  | plain
  | split("the user said:")[1:]
  | join("the user said:")
  | "Refused your \($tool) call: \(filled)";

def is_dialog: type == "object" and has("questions") and has("answers");

def read_told($tools):
  if .toolUseResult | is_dialog then .toolUseResult | read_dialog
  elif .toolDenialKind == "user-rejected" then read_refusal($tools)
  else read_prompt end;

# After going back to an earlier point, the new message has the parent of the one it replaces.
def without_rewound($row):
  if $row | is_typed and has("parentUuid") then
    (map(has("parent") and .parent == $row.parentUuid) | index(true)) as $first
    | .[:$first]
  else . end;

def add_told($row; $text):
  if any(.[]; .id == $row.uuid) then .
  else
    without_rewound($row)
    + [{id: $row.uuid, sent: $row.timestamp, text: $text}
       + if $row | is_typed and has("parentUuid") then {parent: $row.parentUuid} else {} end]
  end;

def read_messages:
  reduce (inputs | fromjson? | as_message) as $row ({tools: {}, messages: []};
    if $row.type == "assistant" then
      reduce ($row.message.content | arrays[] | select(.type == "tool_use")) as $call (.;
        .tools[$call.id] = $call.name)
    elif $row.type == "user" then
      .tools as $tools
      | reduce ($row | read_told($tools)) as $text (.; .messages |= add_told($row; $text))
    else . end)
  | .messages;

def render: "<message sent=\"\(.sent)\">\n\(.text)\n</message>";
def measure: .size = (render | units) + 1;
def total: map(.size) | add // 0;

def cut_middle($excess):
  ([kept_at_each_end, ((length - (gap | length) - $excess) / 2 | floor)] | max) as $kept
  | if $kept * 2 + (gap | length) >= length then . else .[:$kept] + gap + .[-$kept:] end;

# Cuts the middle of the oldest messages first, then leaves out the oldest.
def fit($room):
  reduce range(length) as $oldest (map(measure);
    (total - $room) as $excess
    | if $excess > 0 then .[$oldest] |= (.text |= cut_middle($excess) | measure) else . end)
  | until(total <= $room; .[1:]);

def render_all($count):
  ($count - length) as $dropped
  | [($dropped | select(. > 0) | left_out), (.[] | render)]
  | join("\n");

(limit - ("\(intro)\n\n\(title)\n\n\(99999 | left_out)\n" | units)) as $room
| read_messages
| length as $count
| if $count == 0 then intro
  else "\(intro)\n\n\(title)\n\n\(fit($room) | render_all($count))" end
