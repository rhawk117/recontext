---
name: flight-plan
description: Picks the right way to work for the request at hand and carries it through to a proven finish. Use it at the start of any request that will take more than a few tool calls, whatever the kind of work, such as fixing, building, refactoring, reviewing, researching, deciding, writing, or changing files and systems that are in use. Use it again when a plan stops working. Leave it out for a quick question or a one-line change.
disable-model-invocation: true
---

<frame>
Settle these before the first change, and tell the user in a few lines:

- **Done:** what will be true at the end, and the command, file or source that will prove it.
- **Limits:** everything the user and the project's own files say to keep, avoid or ask about.
- **Unknowns:** look up what the files or docs can answer. Ask the user, all in one go, only about what is theirs to decide and costly to get wrong. State any other assumption and go on.

</frame>

<route>
Pick the row by what the user needs at the end, not by the words they used. A request that needs two rows is two pieces of work, done in order.

| The user needs                         | Start with                                                 | Then                                                                                           | Proven when                                                                                              |
| -------------------------------------- | ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| An answer                              | What the question turns on, and only that                  | Give the answer first, then the reason                                                         | Each claim points at a line, an output or a source you opened                                            |
| A fault gone                           | Making it fail on demand                                   | Halve the search space until one cause explains every symptom, then fix that cause             | The same trigger passes, you can say why it failed, and the harm it already did is put right or reported |
| Something new                          | The nearest existing example, and everything that calls it | Settle the interfaces, get the thinnest version running end to end, then widen it              | The check from the frame passes, and so does one way it should fail                                      |
| The same behavior in better shape      | A record of what it does today, odd cases and callers too  | Change one thing at a time and compare after each                                              | The outputs and side effects match the record                                                            |
| A verdict on someone's work            | The change itself and what depends on it                   | Try to break it, and keep only what you can show failing                                       | Each finding names an input and the wrong result it gives                                                |
| A decision                             | What would change the answer                               | Look for evidence against the option you lean to, and check the date and origin of each source | One recommendation stands, with its cost and what would flip it                                          |
| Words for someone                      | Who reads it and what they must do next                    | Draft it, then cut what does not help them do that                                             | Every fact is checked against where it came from                                                         |
| Files, data or a system in use changed | Its current state, and everything that points at it        | List what will change, know the way back, and get a yes for what cannot be undone              | You read the state back afterwards                                                                       |

</route>

<work>

- Work in pieces small enough that one check settles each. Do one, check it, then start the next.
- Keep the decisions here and send the reading out: give broad searches and long logs to a subagent with one question and the form of answer you want. Do small or connected work yourself.
- Go back to the frame when a fact contradicts the plan, the same fix fails twice, or a piece outgrows what you framed. Tell the user if Done or a limit has to change.
- The moment to call `mcp__recontext__compact` is between two pieces of work.

</work>

<land>

1. Run the proof from the frame and read its output.
2. Go through the user's messages and the limits line by line, and check each one.
3. Report the result first, then what the user has to do or pass on now, above all about harm your change does not undo. After that, name what is unproven, left out, or decided on their behalf.

</land>
