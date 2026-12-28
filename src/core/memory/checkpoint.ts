import type { Message, ToolCall } from '../context/transcript';
import { readText, readTexts } from '../input';
import type { Fields } from '../input';
import { joinSections, renderList } from '../sections';
import { isOwnTool, isSavingTool } from '../tool_names';

export interface Checkpoint {
    readonly goal: string;
    readonly constraints: readonly string[];
    readonly state: string;
    readonly facts: readonly string[];
    readonly next: string;
}

export interface SavedCheckpoint {
    readonly checkpoint: Checkpoint;
    readonly isCurrent: boolean;
}

const CONSTRAINTS = 'The user asked you to stick to this:';
const FACTS = 'Facts:';

export function readCheckpoint(input: Fields): Checkpoint | null {
    const goal = readText(input['goal']);
    const state = readText(input['state']);
    const next = readText(input['next']);

    if (goal === null || state === null || next === null) {
        return null;
    }

    return {
        goal,
        constraints: readTexts(input['constraints']),
        state,
        facts: readTexts(input['facts']),
        next,
    };
}

function isSave({ tool, input }: ToolCall): boolean {
    return isSavingTool(tool) && readCheckpoint(input) !== null;
}

export function hasWorkSinceSave(transcript: readonly Message[]): boolean {
    const calls = transcript.flatMap(({ toolUses }) => toolUses);
    const lastSave = calls.findLastIndex((call) => isSave(call));

    return calls.slice(lastSave + 1).some(({ tool }) => !isOwnTool(tool));
}

export function outdate(saved: SavedCheckpoint | null): SavedCheckpoint | null {
    if (saved === null) {
        return null;
    }

    return { checkpoint: saved.checkpoint, isCurrent: false };
}

export function renderCheckpoint(checkpoint: Checkpoint): string {
    return joinSections([
        `Goal: ${checkpoint.goal}`,
        renderList(CONSTRAINTS, checkpoint.constraints),
        `State: ${checkpoint.state}`,
        renderList(FACTS, checkpoint.facts),
        `Next: ${checkpoint.next}`,
    ]);
}

export function renderLastingParts(checkpoint: Checkpoint): string {
    return joinSections([
        renderList(CONSTRAINTS, checkpoint.constraints),
        renderList(FACTS, checkpoint.facts),
    ]);
}
