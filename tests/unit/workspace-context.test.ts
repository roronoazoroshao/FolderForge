import { afterEach, describe, expect, it, vi } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { agentPrincipalFromCredential } from '../../src/core/principal.js';
import { TrustedHostConsentService } from '../../src/operator/trusted-host-consent.js';
import { TrustedHostStore } from '../../src/operator/trusted-host-store.js';
import { FleetManager } from '../../src/provisioner/fleet-manager.js';
import { FleetProfileTransaction } from '../../src/provisioner/fleet-profile-transaction.js';
import { WorkspaceContextResolver } from '../../src/workspace/workspace-context.js';

const roots: string[] = [];
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }); });

function fixture(authMode: 'token' | 'api-key' = 'token') {
  const root = mkdtempSync(join(tmpdir(), 'ff-context-'));
  roots.push(root);
  const project = join(root, 'repo');
  mkdirSync(project);
  let session = 0;
  let now = Date.now();
  const clock = () => now;
  const fleet = new FleetManager(root, {
    mainJs: fileURLToPath(import.meta.url), allowTrustedHostExecution: true,
    spawn: () => ({ sessionId: 'executor-' + ++session, pid: 900001 }), isAlive: () => false, stopSession: () => {},
  });
  const tuple = { toolsPreset: 'full', policyMode: 'dev', terminalExecution: 'trusted-host' } as const;
  const created = fleet.create({ projectPath: project, ...tuple, authMode });
  const id = created.instance.id;
  const principal = agentPrincipalFromCredential(created.apiKey ?? created.token);
  const uid = process.getuid?.() ?? 0;
  const store = new TrustedHostStore({ operatorRoot: join(root, 'operator'), currentUid: uid, now: clock });
  const consent = new TrustedHostConsentService({ fleet, store, installationId: 'fixture',
    serviceUid: uid, now: clock, isWriteFrozen: () => false, recordAudit: () => {} });
  function approve(policyMode: string = tuple.policyMode) {
    const req = consent.requestProfile(id, { ...tuple, policyMode }, { id: 'credential:owner', role: 'admin' });
    const pending = store.readPending(req.requestId)!;
    store.consumeLocalApproval(req.requestId, pending.scopeHash);
    return pending;
  }
  const pending = approve();
  fleet.start(id);
  const resolver = new WorkspaceContextResolver(fleet, consent, clock);
  return { root, project, fleet, consent, id, principal, pending, store, approve, resolver, expire: () => { now += 86_400_000; } };
}

describe('server-issued trusted-host workspace context', () => {
  it('refuses a consent service backed by a different registry', () => {
    const h = fixture();
    const other = fixture();
    expect(() => new WorkspaceContextResolver(h.fleet, other.consent)).toThrow('WORKSPACE_REGISTRY_MISMATCH');
  });

  it.skipIf(process.platform === 'win32')('denies a dangling journal link without recovering it', () => {
    const h = fixture();
    const binding = h.resolver.bind(h.id, h.principal);
    symlinkSync('missing', join(h.root, '.folderforge/fleet-profile.journal'));
    expect(() => h.resolver.resolve(binding, h.principal)).toThrow('FLEET_PROFILE_BUSY');
  });

  it('denies new and existing bindings while a cooperating Fleet writer holds its lock before PREPARED', () => {
    const h = fixture();
    const binding = h.resolver.bind(h.id, h.principal);
    const lock = join(h.root, '.folderforge', 'fleet-profile.lock');
    const transaction = new FleetProfileTransaction({ root: h.root, authorize: () => {} });
    transaction.runGuardedMutation(() => {
      const lockBefore = readFileSync(lock, 'utf8');
      expect(existsSync(join(h.root, '.folderforge', 'fleet-profile.journal'))).toBe(false);
      expect(() => h.resolver.bind(h.id, h.principal)).toThrow('FLEET_PROFILE_BUSY');
      expect(() => h.resolver.resolve(binding, h.principal)).toThrow('FLEET_PROFILE_BUSY');
      expect(readFileSync(lock, 'utf8')).toBe(lockBefore);
    });
    expect(existsSync(lock)).toBe(false);
    expect(h.resolver.resolve(binding, h.principal).grantId).toBe(h.pending.requestId);
  });

  it('denies a lock recovery guard without attempting recovery or adopting another writer', () => {
    const h = fixture();
    const binding = h.resolver.bind(h.id, h.principal);
    const recoveryGuard = join(h.root, '.folderforge', 'fleet-profile.lock.reclaim');
    writeFileSync(recoveryGuard, 'recovery in progress', { mode: 0o600 });
    expect(() => h.resolver.bind(h.id, h.principal)).toThrow('FLEET_PROFILE_BUSY');
    expect(() => h.resolver.resolve(binding, h.principal)).toThrow('FLEET_PROFILE_BUSY');
    expect(readFileSync(recoveryGuard, 'utf8')).toBe('recovery in progress');
    unlinkSync(recoveryGuard);
    expect(h.resolver.resolve(binding, h.principal).grantId).toBe(h.pending.requestId);
  });

  it('rechecks the mutation fence after reading the authoritative inventory', () => {
    const h = fixture();
    const binding = h.resolver.bind(h.id, h.principal);
    const lock = join(h.root, '.folderforge', 'fleet-profile.lock');
    const assertInventoryCurrent = h.fleet.assertDeletionInventoryCurrent.bind(h.fleet);
    const writer = vi.spyOn(h.fleet, 'assertDeletionInventoryCurrent').mockImplementationOnce(() => {
      assertInventoryCurrent();
      writeFileSync(lock, String(process.pid), { mode: 0o600 });
    });
    expect(() => h.resolver.resolve(binding, h.principal)).toThrow('FLEET_PROFILE_BUSY');
    expect(readFileSync(lock, 'utf8')).toBe(String(process.pid));
    writer.mockRestore();
    unlinkSync(lock);
    expect(h.resolver.resolve(binding, h.principal).grantId).toBe(h.pending.requestId);
  });

  it('requires a current owner grant despite legacy startup opt-in and rejects another issuer', () => {
    const h = fixture();
    const other = fixture();
    const binding = h.resolver.bind(h.id, h.principal);
    expect(() => other.resolver.resolve(binding, h.principal)).toThrow('WORKSPACE_BINDING_INVALID');
    h.store.revoke(h.pending.identity);
    expect(h.fleet.get(h.id).state).toBe('running');
    expect(() => h.resolver.bind(h.id, h.principal)).toThrow('TRUSTED_HOST_CONSENT_REQUIRED');
  });

  it.each(['token', 'api-key'] as const)('resolves owner consent and a logical executor for %s', mode => {
    const h = fixture(mode);
    const binding = h.resolver.bind(h.id, h.principal);
    const snapshot = h.resolver.resolve(binding, { ...h.principal });
    expect(snapshot).toMatchObject({ workspaceId: h.id, canonicalRoot: realpathSync(h.project),
      grantId: h.pending.requestId, grantRevision: h.pending.identity.revocationGeneration,
      principalId: h.principal.id, sessionId: null, executionMode: 'trusted-host', effectiveLimits: {} });
    expect(snapshot.capsuleId).toContain(h.fleet.get(h.id).leaseId);
    expect(Object.isFrozen(snapshot) && Object.isFrozen(snapshot.effectiveLimits) && Object.isFrozen(binding)).toBe(true);
    expect(JSON.stringify(binding)).toBe('{}');
    expect(h.resolver.resolve(binding, h.principal).operationId).not.toBe(snapshot.operationId);
    expect(() => h.resolver.resolve({ ...binding, canonicalRoot: '/' } as typeof binding, h.principal)).toThrow();
  });

  it('requires the same authenticated static agent and exact protocol session', () => {
    const h = fixture();
    const principal = { ...h.principal, sessionId: 'mcp-A' };
    const binding = h.resolver.bind(h.id, principal);
    for (const changed of [h.principal, { ...principal, sessionId: 'mcp-B' }, { ...principal, role: 'admin' as const },
      { ...principal, id: 'credential:other' }, { ...principal, authMode: 'oauth' as const }, { ...principal, authMode: 'none' as const }]) {
      expect(() => h.resolver.resolve(binding, changed)).toThrow();
    }
    expect(h.resolver.resolve(binding, { ...principal }).sessionId).toBe('mcp-A');
    h.expire();
    expect(() => h.resolver.resolve(binding, principal)).toThrow();
  });

  it.each(['persisted session', 'digest suffix', 'pending journal', 'project scope', 'capsule scope'])('refuses changed %s', change => {
    const h = fixture();
    const binding = h.resolver.bind(h.id, h.principal);
    const principal = { ...h.principal };
    if (change === 'project scope') principal.projectId = 'project:other';
    else if (change === 'capsule scope') principal.capsuleId = 'capsule:other';
    else if (change === 'pending journal') writeFileSync(join(h.root, '.folderforge/fleet-profile.journal'), 'in progress');
    else {
      const path = join(h.root, '.folderforge/fleet.json');
      const inventory = JSON.parse(readFileSync(path, 'utf8'));
      const row = inventory.instances[0];
      if (change === 'persisted session') row.sessionId = 'other-executor';
      else row.tokenSha256 = row.tokenSha256.slice(0, 24) + '0'.repeat(40);
      writeFileSync(path, JSON.stringify(inventory));
    }
    expect(() => h.resolver.resolve(binding, principal)).toThrow();
  });

  it.each(['directory', 'revoke', 'profile', 'rotate', 'stop', 'restart', 'new grant'] as const)('rejects changed %s', change => {
    const h = fixture();
    const binding = h.resolver.bind(h.id, h.principal);
    switch (change) {
      case 'directory': renameSync(h.project, join(h.root, 'old')); mkdirSync(h.project); break;
      case 'revoke': h.store.revoke(h.pending.identity); break;
      case 'profile': h.fleet.stop(h.id); h.fleet.setPolicyMode(h.id, 'safe'); h.fleet.start(h.id); break;
      case 'rotate': {
        h.fleet.stop(h.id);
        const rotated = h.fleet.rotateCredential(h.id);
        h.fleet.start(h.id);
        const replacement = agentPrincipalFromCredential(rotated.credential);
        expect(h.resolver.bind(h.id, replacement)).toBeDefined();
        expect(() => h.resolver.bind(h.id, h.principal)).toThrow();
        break;
      }
      case 'stop': h.fleet.stop(h.id); break;
      case 'restart': h.fleet.restart(h.id); break;
      case 'new grant': {
        h.fleet.stop(h.id);
        h.fleet.setPolicyMode(h.id, 'safe');
        const replacement = h.approve('safe');
        expect(replacement.requestId).not.toBe(h.pending.requestId);
        expect(replacement.identity.revocationGeneration).toBe(h.pending.identity.revocationGeneration);
        h.fleet.start(h.id);
        expect(h.resolver.resolve(h.resolver.bind(h.id, h.principal), h.principal).grantId).toBe(replacement.requestId);
        break;
      }
    }
    expect(() => h.resolver.resolve(binding, h.principal)).toThrow();
  });
});
