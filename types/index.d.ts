declare module 'claude-code' {
    interface RecontextCheckpoint {
        readonly goal: string;
        readonly constraints: readonly string[];
        readonly state: string;
        readonly facts: readonly string[];
        readonly next: string;
    }

    interface RecontextMessageLog {
        readonly messages: ReadonlyArray<{
            readonly sentAt: number;
            readonly text: string;
        }>;
        readonly droppedCount: number;
    }

    interface PluginState {
        recontext: {
            savedCheckpoint: {
                readonly checkpoint: RecontextCheckpoint;
                readonly isCurrent: boolean;
            } | null;
            userMessages: RecontextMessageLog;
        };
    }
}
