import { readFields, readText } from '../input';
import type { Fields } from '../input';
import { joinSections } from '../sections';

export interface SlashCommand {
    readonly name: string;
    readonly args: string;
}

const USER_ORIGINS: ReadonlySet<string> = new Set([
    'composer',
    'bridge',
    'sdk',
]);

const NO_PREFERENCE = '[No preference]';
const REFUSAL_MARK = 'the user said:';

export function isFromUser(origin: string): boolean {
    return USER_ORIGINS.has(origin);
}

export function readCommand({ name, args }: SlashCommand): string | null {
    const text = readText(args);

    if (text === null) {
        return null;
    }

    return `/${name} ${text}`;
}

export function readRefusal(tool: string, error: string): string | null {
    const [, ...afterMark] = error.split(REFUSAL_MARK);
    const reason = readText(afterMark.join(REFUSAL_MARK));

    if (reason === null) {
        return null;
    }

    return `Refused your ${tool} call: ${reason}`;
}

function readPick(answer: unknown, annotation: Fields): string | null {
    if (answer === NO_PREFERENCE || annotation['unanswered'] != null) {
        return null;
    }

    return readText(answer);
}

function readAnswer(question: string, dialog: Fields): string | null {
    const annotation = readFields(readFields(dialog['annotations'])[question]);
    const pick = readPick(readFields(dialog['answers'])[question], annotation);
    const note = readText(annotation['notes']);
    const parts = [pick, note].filter((part) => part !== null);

    if (parts.length === 0) {
        return null;
    }

    return `You asked: ${question}\nAnswer: ${parts.join('. Note: ')}`;
}

export function readDialogReply(result: unknown): string | null {
    const dialog = readFields(result);

    if (dialog['afkTimeoutMs'] != null) {
        return null;
    }

    const questions = Object.keys(readFields(dialog['answers']));
    const answers = questions.map((question) => readAnswer(question, dialog));
    const response = readText(dialog['response']);

    return readText(joinSections([...answers, response]));
}
