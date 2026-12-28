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

    type RecontextAction =
        | { readonly kind: 'trim'; readonly keep: readonly string[] }
        | { readonly kind: 'compact' };

    interface PluginState {
        recontext: {
            actionState:
                | { readonly status: 'none' }
                | {
                      readonly status: 'queued' | 'running';
                      readonly action: RecontextAction;
                  };
            agentTasks: StateFamily<RecontextMessageLog>;
            announcedLevel: 'calm' | 'trim' | 'compact';
            canResume: boolean;
            clearedCalls: readonly string[];
            compactionPoint: number | null;
            hintedAt: number;
            savedCheckpoint: {
                readonly checkpoint: RecontextCheckpoint;
                readonly isCurrent: boolean;
            } | null;
            userMessages: RecontextMessageLog;
        };
    }
}
