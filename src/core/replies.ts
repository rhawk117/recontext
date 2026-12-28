type Fields = Readonly<Record<string, unknown>>;

const REFUSAL_MARK = 'the user said:';
const NO_PREFERENCE = '[No preference]';

function readFields(value: unknown): Fields {
    return typeof value === 'object' && value !== null ? { ...value } : {};
}

function readString(value: unknown): string {
    return typeof value === 'string' ? value.trim() : '';
}

function describeAnswer(question: string, result: Fields): string[] {
    const answer = readString(readFields(result['answers'])[question]);
    const details = readFields(readFields(result['annotations'])[question]);
    const notes = readString(details['notes']);
    const isAnswered =
        answer !== NO_PREFERENCE && details['unanswered'] == null;
    const reply = [isAnswered ? answer : '', notes]
        .filter((part) => part !== '')
        .join('. Note: ');

    return reply === '' ? [] : [`You asked: ${question}\nAnswer: ${reply}`];
}

export function readDialogReply(value: unknown): string {
    const result = readFields(value);

    if (result['afkTimeoutMs'] != null) {
        return '';
    }

    const questions = Object.keys(readFields(result['answers']));
    const answers = questions.flatMap((one) => describeAnswer(one, result));
    const response = readString(result['response']);

    return [...answers, response].filter((part) => part !== '').join('\n');
}

export function readRefusal(tool: string, text: string): string {
    const start = text.indexOf(REFUSAL_MARK);
    const reason =
        start === -1 ? '' : text.slice(start + REFUSAL_MARK.length).trim();

    return reason === '' ? '' : `Refused your ${tool} call: ${reason}`;
}
