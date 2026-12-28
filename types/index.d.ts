declare module 'claude-code' {
    interface RecontextCheckpoint {
        readonly goal: string;
        readonly constraints: readonly string[];
        readonly state: string;
        readonly facts: readonly string[];
        readonly next: string;
    }

    interface RecontextWords {
        readonly said: ReadonlyArray<{
            readonly at: number;
            readonly text: string;
        }>;
        readonly dropped: number;
    }

    interface PluginState {
        recontext: {
            announced: 'calm' | 'trim' | 'compact';
            canResume: boolean;
            checkpoint: {
                readonly checkpoint: RecontextCheckpoint;
                readonly isCurrent: boolean;
            } | null;
            cleared: readonly string[];
            hintedAt: number;
            limit: number | null;
            pending:
                | {
                      readonly kind: 'trim';
                      readonly next: string;
                      readonly keep: readonly string[];
                  }
                | { readonly kind: 'compact'; readonly next: string }
                | null;
            task: StateFamily<RecontextWords>;
            words: RecontextWords;
        };
    }
}
