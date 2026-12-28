declare module 'claude-code' {
    interface PluginState {
        recontext: {
            announced: 'calm' | 'notice' | 'trim' | 'compact';
            canResume: boolean;
            checkpoint: {
                readonly goal: string;
                readonly state: string;
                readonly next: string;
                readonly keep: readonly string[];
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
        };
    }
}
