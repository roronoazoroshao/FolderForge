import type { ManagedAuthorizedRunContext } from '../workspace/workspace-context.js';
import type { TaskAuthority } from './mcp-task-manager.js';

export type ManagedAuthorityGuard = () => Promise<ManagedAuthorizedRunContext>;

// A managed task is accessible only from the same verified launch, grant and
// server-issued transport session. No credential digest or operation UUID
// is persisted. A reconnect or regrant cannot adopt old task authority.
function taskKey(context: ManagedAuthorizedRunContext): string {
  return JSON.stringify([
    context.authority, context.workspaceId, context.canonicalRoot, context.workspaceFingerprint,
    context.grantId, context.grantRevision, context.leaseId, context.executorSessionId,
    context.executorPid, context.authMode, context.toolsPreset, context.policyMode,
    context.principalId, context.sessionId,
  ]);
}

export async function managedTaskAuthority(guard: ManagedAuthorityGuard): Promise<TaskAuthority> {
  const key = taskKey(await guard());
  return { key, revalidate: async () => taskKey(await guard()), workspaceAttachment: guard };
}
