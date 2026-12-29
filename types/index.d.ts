declare module 'claude-code' {
    interface RecontextMessageLog {
        readonly messages: ReadonlyArray<{
            readonly sentAt: number;
            readonly text: string;
        }>;
        readonly droppedCount: number;
    }

    interface PluginState {
        recontext: {
            userMessages: RecontextMessageLog;
        };
    }
}
