declare module 'claude-code' {
    interface PluginState {
        recontext: {
            announced: 'calm' | 'trim' | 'compact';
            canResume: boolean;
            checkpoint: {
                readonly goal: string;
                readonly constraints: readonly string[];
                readonly state: string;
                readonly facts: readonly string[];
                readonly next: string;
            } | null;
            limit: number | null;
            pending:
                | {
                      readonly kind: 'trim';
                      readonly next: string;
                      readonly keep: readonly string[];
                  }
                | { readonly kind: 'compact'; readonly next: string }
                | null;
            words: {
                readonly texts: readonly string[];
                readonly dropped: number;
            };
        };
    }
}
