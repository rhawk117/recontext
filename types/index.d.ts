declare module 'claude-code' {
    interface PluginState {
        recontext: {
            tally: ReadonlyArray<{
                readonly tool: string;
                readonly calls: number;
            }>;
        };
    }
}
