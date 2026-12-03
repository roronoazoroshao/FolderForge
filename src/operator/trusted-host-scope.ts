import { createHash } from 'node:crypto';
import { lstatSync } from 'node:fs';
import { isAbsolute, normalize, sep } from 'node:path';
import { canonicalCandidatePath, canonicalExistingPath, isPathWithin, samePath } from '../core/path-identity.js';

export interface FleetProfileTuple {
  toolsPreset: string;
  policyMode: string;
  terminalExecution: 'sandbox-required' | 'trusted-host';
}

export interface ConsentIdentity {
  installationId: string;
  serviceUid: number;
  instanceId: string;
  workspaceRealpath: string;
  /** Present on directory-bound grants; absent only on legacy path-only records. */
  workspaceFingerprint?: string;
  authMode: 'token' | 'api-key' | 'oauth' | 'none';
  revocationGeneration: number;
}

/** A symlinked allowed project must not expose the host-only operator store. */
export function operatorStateOutsideProjects(operatorRoot: string, projectRoots: string[]): boolean {
  try {
    const protectedRoot = canonicalCandidatePath(operatorRoot);
    return projectRoots.every((root) => {
      const canonical = canonicalCandidatePath(root);
      return !isPathWithin(canonical, protectedRoot) && !isPathWithin(protectedRoot, canonical);
    });
  } catch {
    return false; // Ambiguous filesystem identity fails closed.
  }
}

/**
 * Bind to the existing directory object, not merely to a reusable pathname.
 * This is a point-in-time attachment check, not a root-fd or OS sandbox.
 */
export function workspaceFingerprint(root: string): string {
  const canonical = canonicalExistingPath(root);
  if (!samePath(root, canonical)) throw new Error('CONSENT_WORKSPACE_CHANGED');
  const stat = lstatSync(canonical, { bigint: true });
  if (!stat.isDirectory() || stat.ino <= 0n || stat.dev < 0n || stat.birthtimeNs <= 0n) {
    throw new Error('CONSENT_WORKSPACE_UNVERIFIABLE');
  }
  return `${stat.dev}:${stat.ino}:${stat.birthtimeNs}`;
}

/** The digest excludes volatile Fleet revision; the pending intent CAS tracks that independently. */
export function scopeDigest(tuple: FleetProfileTuple, identity: ConsentIdentity): string {
  if (identity.authMode === 'none') throw new Error('TRUSTED_HOST_AUTH_REQUIRED');
  if (!identity.installationId || !identity.instanceId || !identity.workspaceRealpath ||
      !Number.isSafeInteger(identity.serviceUid) || identity.serviceUid < 0 ||
      !Number.isSafeInteger(identity.revocationGeneration) || identity.revocationGeneration < 0 ||
      !isAbsolute(identity.workspaceRealpath) ||
      normalize(identity.workspaceRealpath) !== identity.workspaceRealpath ||
      identity.workspaceRealpath.split(sep).includes('..') ||
      !tuple.toolsPreset || !tuple.policyMode ||
      !['sandbox-required', 'trusted-host'].includes(tuple.terminalExecution)) {
    throw new Error('INVALID_TRUSTED_HOST_SCOPE');
  }
  if (identity.workspaceFingerprint !== undefined &&
      (typeof identity.workspaceFingerprint !== 'string' || !/^\d+:\d+:\d+$/.test(identity.workspaceFingerprint))) {
    throw new Error('INVALID_TRUSTED_HOST_SCOPE');
  }
  // Explicit ordered fields avoid JS object insertion order altering a capability identity.
  return createHash('sha256').update(JSON.stringify([
    identity.workspaceFingerprint === undefined ? 'folderforge-trusted-host-scope-v1' : 'folderforge-trusted-host-scope-v2',
    identity.installationId, identity.serviceUid, identity.instanceId,
    identity.workspaceRealpath, identity.authMode, identity.revocationGeneration,
    tuple.toolsPreset, tuple.policyMode, tuple.terminalExecution,
    ...(identity.workspaceFingerprint === undefined ? [] : [identity.workspaceFingerprint]),
  ])).digest('hex');
}
