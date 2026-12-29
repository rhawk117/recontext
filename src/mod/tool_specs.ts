import type { RegisteredToolSpec } from 'claude-code';

export const CLEAR_SPEC: RegisteredToolSpec = {
    name: 'clear',
    description:
        "Clear your context and start again with a note you write. You keep the note, the user's own messages word for word and the path of the old transcript. Tool results are gone, files stay as they are. The time for it is when one piece of work is finished and checked and another one is next. Runs after your turn ends, then resumes you.",
    inputSchema: {
        type: 'object',
        properties: {
            note: {
                type: 'string',
                description:
                    "What you need to carry on: the next step, what is done and what proves it, decisions with their reasons, what failed, and full paths of the files that matter. It need not be complete, and the user's messages come back without it.",
            },
        },
        required: ['note'],
    },
    isDeferred: false,
};
