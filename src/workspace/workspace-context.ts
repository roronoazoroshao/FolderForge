import { randomUUID } from 'node:crypto';
import { projectPrincipalId } from '../core/principal.js';
import type { ToolPrincipal } from '../core/types.js';
import type { TrustedHostConsentService, WorkspaceGrantContext } from '../operator/trusted-host-consent.js';
import type { FleetManager } from '../provisioner/fleet-manager.js';

declare const issuedBinding: unique symbol;
export type WorkspaceBinding = Readonly<{ [issuedBinding]: true }>;

export type AuthorizedRunContext = WorkspaceGrantContext & Readonly<{
  principalId: string;
  sessionId: string | null;
  capsuleId: string;
  operationId: string;
  executionMode: 'trusted-host';
  effectiveLimits: Readonly<Record<string, never>>;
}>;

interface BindingState {
  grant: WorkspaceGrantContext;
  tokenSha256: string;
  leaseId: string;
  executorSessionId: string;
  principalId: string;
  sessionId: string | null;
  expiresAt: number;
}

// Server-private, in-process contract. Callers must provide an authenticated
// principal and registry-selected Fleet ID. No transport or reattach API.
export class WorkspaceContextResolver {
  readonly #bindings = new WeakMap<WorkspaceBinding, BindingState>();

  constructor(
    private readonly fleet: FleetManager,
    private readonly consent: TrustedHostConsentService,
    private readonly now: () => number = Date.now,
  ) {
    if (!consent.usesFleet(fleet)) throw new Error('WORKSPACE_REGISTRY_MISMATCH');
  }

  bind(instanceId: string, principal: ToolPrincipal): WorkspaceBinding {
    const current = this.current(instanceId, principal);
    const binding = Object.freeze({}) as WorkspaceBinding;
    // Limit the age of the authentication binding independently of tool quotas.
    this.#bindings.set(binding, { ...current, expiresAt: this.now() + 300_000 });
    return binding;
  }

  resolve(binding: WorkspaceBinding, principal: ToolPrincipal): AuthorizedRunContext {
    const pinned = this.#bindings.get(binding);
    if (!pinned || this.now() >= pinned.expiresAt) throw new Error('WORKSPACE_BINDING_INVALID');
    const current = this.current(pinned.grant.workspaceId, principal);
    const grant = current.grant;
    if (current.principalId !== pinned.principalId || current.sessionId !== pinned.sessionId ||
        current.tokenSha256 !== pinned.tokenSha256 || current.leaseId !== pinned.leaseId ||
        current.executorSessionId !== pinned.executorSessionId || grant.workspaceId !== pinned.grant.workspaceId ||
        grant.canonicalRoot !== pinned.grant.canonicalRoot || grant.grantId !== pinned.grant.grantId ||
        grant.grantRevision !== pinned.grant.grantRevision) throw new Error('WORKSPACE_BINDING_STALE');
    return Object.freeze({
      ...grant, principalId: current.principalId, sessionId: current.sessionId,
      // Logical Fleet executor identity only. Records neither child health, effective child configuration nor OS isolation.
      capsuleId: 'fleet:' + grant.workspaceId + ':' + current.leaseId,
      operationId: randomUUID(), executionMode: 'trusted-host', effectiveLimits: Object.freeze({}),
    });
  }

  private current(instanceId: string, principal: ToolPrincipal): Omit<BindingState, 'expiresAt'> {
    const record = this.fleet.getCurrentForAuthorization(instanceId);
    if ((record.authMode !== 'token' && record.authMode !== 'api-key') ||
        principal.role !== 'agent' || principal.authMode !== 'token' ||
        !record.tokenSha256 || !/^[0-9a-f]{64}$/.test(record.tokenSha256) ||
        principal.id !== 'credential:' + record.tokenSha256.slice(0, 24)) {
      throw new Error('WORKSPACE_CREDENTIAL_REQUIRED');
    }
    if (record.terminalExecution !== 'trusted-host' || record.state !== 'running' ||
        !record.leaseId || !record.sessionId) throw new Error('WORKSPACE_EXECUTOR_UNAVAILABLE');
    const grant = this.consent.resolveWorkspaceGrant(instanceId, {
      toolsPreset: record.toolsPreset, policyMode: record.policyMode, terminalExecution: record.terminalExecution,
    }, true);
    this.fleet.getCurrentForAuthorization(instanceId);
    if ((principal.projectId !== undefined && principal.projectId !== projectPrincipalId(grant.canonicalRoot)) ||
        (principal.capsuleId !== undefined && principal.capsuleId !== 'fleet:' + grant.workspaceId + ':' + record.leaseId)) {
      throw new Error('WORKSPACE_PRINCIPAL_SCOPE_MISMATCH');
    }
    return {
      grant, tokenSha256: record.tokenSha256, leaseId: record.leaseId, executorSessionId: record.sessionId,
      principalId: principal.id, sessionId: principal.sessionId ?? null,
    };
  }
}
