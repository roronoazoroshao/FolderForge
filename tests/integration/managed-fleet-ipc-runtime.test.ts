import { type ChildProcess } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProcessManager } from '../../src/managers/process-manager.js';
import { TrustedHostConsentService } from '../../src/operator/trusted-host-consent.js';
import { TrustedHostStore } from '../../src/operator/trusted-host-store.js';
import { FleetManager } from '../../src/provisioner/fleet-manager.js';
import { WorkspaceContextResolver } from '../../src/workspace/workspace-context.js';

const cleanups: Array<() => Promise<void>> = [];
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

async function freePort(): Promise<number> {
  const server = createServer();
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('No fixture port');
  const port = address.port;
  await new Promise<void>((resolve, reject) => {
    server.close(error => error ? reject(error) : resolve());
  });
  return port;
}

// Direct Vitest and coverage runs need not compile dist. Always exercise real
// child startup and native IPC; opt into built-package verification explicitly.
const packaged = process.env.FF_MANAGED_IPC_PACKAGED === '1';
const childMain = fileURLToPath(new URL(packaged ? '../../dist/main.js' : '../../src/main.ts', import.meta.url));
const sourceLoader = import.meta.resolve('tsx');

/** Real runtime child and native IPC, fixture owner store under disposable root.
 * It proves production dispatch wiring, not owner-host or chat-web attestation. */
async function fixture(authMode: 'token' | 'api-key' = 'token', beforeSpawn?: (configPath: string) => void, sharedRoot = false, beforePreflightReply?: (project: string, parent: string) => void, workspaceAlias = false) {
  const parent = mkdtempSync(join(tmpdir(), 'ff-managed-runtime-'));
  const project = join(parent, 'project');
  const outside = join(parent, 'ungranted');
  if (workspaceAlias) {
    const target = join(parent, 'real-project');
    mkdirSync(target);
    symlinkSync(target, project, 'dir');
  } else mkdirSync(project);
  mkdirSync(outside);
  writeFileSync(join(project, 'sentinel.txt'), 'authorized disposable workspace');
  writeFileSync(join(outside, 'outside.txt'), 'ungranted disposable workspace');
  const processes = new ProcessManager();
  const children: ChildProcess[] = [];
  let fallbackCount = 0;
  const clients: Client[] = [];
  cleanups.push(async () => {
    try {
      for (const client of clients) await client.close().catch(() => undefined);
      await processes.stopAllAndWait(1_500);
      for (const child of children) {
        if (child.exitCode === null && child.signalCode === null) {
          child.kill('SIGKILL');
          await vi.waitFor(() => {
            expect(child.exitCode !== null || child.signalCode !== null).toBe(true);
          }, { timeout: 4_000 });
        }
      }
    } finally {
      rmSync(parent, { recursive: true, force: true });
    }
  });
  const uid = process.getuid!();
  const store = new TrustedHostStore({ operatorRoot: join(parent, 'operator'), currentUid: uid, now: Date.now });
  const tuple = { terminalExecution: 'trusted-host', toolsPreset: 'full', policyMode: 'dev' } as const;
  const fleet: FleetManager = new FleetManager(sharedRoot ? project : parent, {
    mainJs: childMain,
    allowTrustedHostExecution: true,
    requireManagedAuthority: true,
    resolveTrustedHostConsent: () => consent,
    spawn: () => { fallbackCount++; throw new Error('Legacy spawner is forbidden in managed fixture'); },
    spawnManaged: (executable, args, cwd, displayCommand, env) => {
      beforeSpawn?.(args[args.indexOf('--config') + 1]!);
      const started = processes.startIpc(executable, packaged ? args : ['--import', sourceLoader, ...args], cwd, displayCommand, env);
      children.push(started.channel);
      if (beforePreflightReply) {
        let preflightId: string | undefined;
        const channel = started.channel;
        channel.prependListener('message', (message: { type?: string, requestId?: string }) => {
          if (message?.type === 'ff-fleet-preflight') preflightId = message.requestId;
        });
        const send = channel.send.bind(channel);
        channel.send = ((message: { type?: string, requestId?: string, ok?: boolean }, ...rest: unknown[]) => {
          if (message?.type === 'ff-fleet-response' && message.ok === true && message.requestId === preflightId) {
            preflightId = undefined;
            beforePreflightReply(project, parent);
          }
          return Reflect.apply(send, channel, [message, ...rest]);
        }) as typeof channel.send;
      }
      return started;
    },
    stopSession: sessionId => processes.stop(sessionId),
    onExit: (sessionId, listener) => processes.onExit(sessionId, listener),
    authorizeManaged: (launch, digest, principal) => resolver.authorizeManaged(launch, digest, principal),
  });
  const consent = new TrustedHostConsentService({
    fleet, store, installationId: 'managed-integration-fixture', serviceUid: uid,
    now: Date.now, isWriteFrozen: () => false, recordAudit: () => {},
  });
  const resolver = new WorkspaceContextResolver(fleet, consent);
  const created = fleet.create({ projectPath: project, ...tuple, authMode, port: await freePort() });
  const id = created.instance.id;
  const credential = (created.apiKey ?? created.token)!;
  function approve() {
    const req = consent.requestProfile(id, tuple, { id: 'credential:fixture-owner', role: 'admin' });
    const pending = store.readPending(req.requestId)!;
    store.consumeLocalApproval(req.requestId, pending.scopeHash);
    return pending;
  }
  const approved = approve();
  const url = new URL(`http://127.0.0.1:${created.instance.port}/mcp`);
  const authHeaders = (secret: string): Record<string, string> => authMode === 'token'
    ? { authorization: `Bearer ${secret}` } : { 'x-api-key': secret };
  const rpc = async (method: string, params: Record<string, unknown>, sessionId?: string, secret = credential) => {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        ...authHeaders(secret), 'content-type': 'application/json', accept: 'application/json, text/event-stream',
        ...(sessionId ? { 'mcp-session-id': sessionId, 'mcp-protocol-version': '2025-11-25' } : {}),
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
      signal: AbortSignal.timeout(2_000),
    });
    return { status: response.status, body: await response.text() };
  };
  const waitReady = async () => {
    await vi.waitFor(() => expect(fleet.effectiveExecutionStatus(id).runtimeVerified).toBe(true),
      { timeout: 8_000, interval: 25 });
    await vi.waitFor(async () => {
      const health = await fetch(new URL('/healthz', url), { signal: AbortSignal.timeout(1_000) });
      expect(health.status).toBe(200);
      await health.text();
    }, { timeout: 4_000 });
  };
  const connect = async (secret = credential) => {
    const client = new Client({ name: 'managed-ipc-test', version: '1.0.0' }, { capabilities: {} });
    clients.push(client);
    const transport = new StreamableHTTPClientTransport(url, { requestInit: { headers: authHeaders(secret) } });
    await client.connect(transport);
    expect(transport.sessionId).toBeTruthy();
    return { client, transport };
  };
  const assertDenied = async (sessionId?: string) => {
    try {
      const response = await rpc('tools/call', { name: 'file_read', arguments: { path: 'sentinel.txt' } }, sessionId);
      expect(response.status).toBeGreaterThanOrEqual(400);
      expect(response.body).not.toContain('authorized disposable workspace');
    } catch (error) {
      // A broker can deliberately terminate a denied executor instead of
      // returning a denial envelope. Never swallow assertions or an alive
      // authority owner's unexpected request failure.
      if (!(error instanceof TypeError) || children.some(c => c.connected)) throw error;
      expect(fleet.effectiveExecutionStatus(id).runtimeVerified).toBe(false);
    }
  };
  return {
    parent, outside, project, fleet, id, store, approved, approve, children, credential,
    fallback: () => fallbackCount, waitReady, connect, rpc, assertDenied, url,
  };
}

describe.skipIf(process.platform === 'win32')(`actual ${packaged ? 'packaged' : 'source'} managed static Fleet IPC`, () => {
  it.each(['token', 'api-key'] as const)('binds actual %s SDK requests to the live grant and launch', async authMode => {
    const h = await fixture(authMode);
    expect(h.fleet.effectiveExecutionStatus(h.id).runtimeVerified).toBe(false);
    h.fleet.start(h.id);
    expect(h.fallback()).toBe(0);
    await h.waitReady();
    expect(h.fleet.get(h.id).pid).toBe(h.children[0]?.pid);
    const { client, transport } = await h.connect();
    expect((await client.listTools()).tools.some(tool => tool.name === 'file_read')).toBe(true);
    const result = await client.callTool({ name: 'file_read', arguments: { path: 'sentinel.txt' } });
    expect(result.isError).not.toBe(true);
    expect(JSON.stringify(result)).toContain('authorized disposable workspace');
    if (authMode === 'token') {
      // The managed authorization path is not a reintroduced call quota.
      // Exceed the retired 60-call window through private IPC and actual SDK.
      const reads = await Promise.all(Array.from({ length: 65 }, () =>
        client.callTool({ name: 'file_read', arguments: { path: 'sentinel.txt' } })));
      for (const read of reads) {
        expect(read.isError).not.toBe(true);
        expect(JSON.stringify(read)).toContain('authorized disposable workspace');
      }
    }

    const forged = await h.rpc('tools/call', { name: 'file_read', arguments: { path: 'sentinel.txt' } }, 'forged-session-id');
    expect(forged.status).toBe(404);
    expect(forged.body).not.toContain('authorized disposable workspace');

    h.store.revoke(h.approved.identity);
    await h.assertDenied(transport.sessionId);
    // Reapproving the same workspace/static credential does not transfer that
    // new grant generation to an old running child or old SDK session.
    const replacement = h.approve();
    expect(replacement.requestId).not.toBe(h.approved.requestId);
    await h.assertDenied(transport.sessionId);
    await h.assertDenied();
  });

  it('never exposes a child with mismatched effective workspace configuration', async () => {
    const h = await fixture();
    const yaml = join(h.parent, '.folderforge', 'fleet', h.id + '.yaml');
    const original = readFileSync(yaml, 'utf8');
    const tampered = original.replace('  allowedDirectories:\n', '  allowedDirectories:\n    - ' + JSON.stringify(h.outside) + '\n');
    expect(tampered).not.toBe(original);
    writeFileSync(yaml, tampered);
    expect(() => h.fleet.start(h.id)).toThrow(/UNMANAGED_FLEET_YAML|FLEET_MANAGED_PROFILE_MISMATCH/);
    expect(h.fallback()).toBe(0);
    expect(h.children).toHaveLength(0);
    expect(h.fleet.effectiveExecutionStatus(h.id).runtimeVerified).toBe(false);
    await expect(fetch(new URL('/healthz', h.url), { signal: AbortSignal.timeout(1_000) })).rejects.toThrow();
  });

  it('rejects changed config bytes after parent validation, before child workspace setup', async () => {
    const h = await fixture('token', configPath => {
      // Swap the snapshot after the parent's validation and before actual
      // spawn. A benign appended comment must still fail exact preflight.
      writeFileSync(configPath, readFileSync(configPath, 'utf8') + '\n# changed after validation\n');
    });
    expect(existsSync(join(h.project, '.folderforge'))).toBe(false);
    h.fleet.start(h.id);
    expect(h.fallback()).toBe(0);
    expect(h.children).toHaveLength(1);
    const child = h.children[0]!;
    await vi.waitFor(() => expect(child.exitCode !== null || child.signalCode !== null).toBe(true), { timeout: 8_000 });
    expect(h.fleet.effectiveExecutionStatus(h.id).runtimeVerified).toBe(false);
    expect(existsSync(join(h.project, '.folderforge'))).toBe(false);
    await expect(fetch(new URL('/healthz', h.url), { signal: AbortSignal.timeout(1_000) })).rejects.toThrow();
  });

  it.each(['token', 'api-key'] as const)('preserves authorized %s launch through a canonical-resolving workspace alias', async authMode => {
    const h = await fixture(authMode, undefined, false, undefined, true);
    expect(realpathSync.native(h.project)).not.toBe(h.project);
    h.fleet.start(h.id);
    await h.waitReady();
    const { client } = await h.connect();
    const result = await client.callTool({ name: 'file_read', arguments: { path: 'sentinel.txt' } });
    expect(result.isError).not.toBe(true);
    expect(JSON.stringify(result)).toContain('authorized disposable workspace');
  });

  it('denies root replacement after PREFLIGHT before any replacement workspace startup writes', async () => {
    let replaced = false;
    const h = await fixture('token', undefined, false, (project, parent) => {
      renameSync(project, join(parent, 'formerly-authorized'));
      mkdirSync(project);
      writeFileSync(join(project, 'sentinel.txt'), 'ungranted replacement');
      replaced = true;
    });
    expect(existsSync(join(h.project, '.folderforge'))).toBe(false);
    h.fleet.start(h.id);
    const child = h.children[0]!;
    await vi.waitFor(() => expect(child.exitCode !== null || child.signalCode !== null).toBe(true), { timeout: 8_000 });
    expect(replaced).toBe(true);
    expect(h.fleet.effectiveExecutionStatus(h.id).runtimeVerified).toBe(false);
    await expect(fetch(new URL('/healthz', h.url), { signal: AbortSignal.timeout(1_000) })).rejects.toThrow();
    expect(existsSync(join(h.project, '.folderforge'))).toBe(false);
  });

  it('closes authority and the actual listener after parent channel disconnect', async () => {
    const h = await fixture();
    h.fleet.start(h.id);
    await h.waitReady();
    const { client } = await h.connect();
    const first = await client.callTool({ name: 'file_read', arguments: { path: 'sentinel.txt' } });
    expect(first.isError).not.toBe(true);

    const child = h.children[0]!;
    expect(child.connected).toBe(true);
    child.disconnect();
    await vi.waitFor(() => expect(h.fleet.effectiveExecutionStatus(h.id).runtimeVerified).toBe(false), { timeout: 4_000 });
    await vi.waitFor(() => expect(child.exitCode !== null || child.signalCode !== null).toBe(true), { timeout: 8_000 });
    await expect(fetch(new URL('/healthz', h.url), { signal: AbortSignal.timeout(1_000) })).rejects.toThrow();
  });

  it('does not recover or rewrite the parent Fleet inventory when parent and child share the workspace root', async () => {
    const h = await fixture('token', undefined, true);
    h.fleet.start(h.id);
    const inventory = join(h.project, '.folderforge', 'fleet.json');
    const before = readFileSync(inventory, 'utf8');
    await h.waitReady();
    const { client } = await h.connect();
    const result = await client.callTool({ name: 'file_read', arguments: { path: 'sentinel.txt' } });
    expect(result.isError).not.toBe(true);
    expect(JSON.stringify(result)).toContain('authorized disposable workspace');
    expect(h.fleet.getCurrentForAuthorization(h.id)).toMatchObject({ state: 'running', pid: h.children[0]?.pid });
    expect(readFileSync(inventory, 'utf8')).toBe(before);
    await client.close();
    await h.fleet.stopForTrustedHostTransition(h.id, { timeoutMs: 4_000 });
    expect(h.fleet.getCurrentForAuthorization(h.id)).toMatchObject({ state: 'stopped' });
    expect(h.fleet.effectiveExecutionStatus(h.id).runtimeVerified).toBe(false);
  });

  it('fences live rotation, verifies exact supervisor stop, then rejects old credentials and sessions', async () => {
    const h = await fixture();
    h.fleet.start(h.id);
    await h.waitReady();
    const { client, transport } = await h.connect();
    const oldSession = transport.sessionId!;
    expect(oldSession).toBeTruthy();
    const oldRead = await client.callTool({ name: 'file_read', arguments: { path: 'sentinel.txt' } });
    expect(oldRead.isError).not.toBe(true);
    const oldChild = h.children[0]!;
    const oldLease = h.fleet.get(h.id).leaseId;
    expect(() => h.fleet.rotateCredential(h.id)).toThrow('FLEET_CHILD_TERMINATION_UNVERIFIED');

    await client.close();
    await h.fleet.stopForTrustedHostTransition(h.id, { timeoutMs: 4_000 });
    expect(oldChild.exitCode !== null || oldChild.signalCode !== null).toBe(true);
    expect(h.fleet.get(h.id)).toMatchObject({ state: 'stopped' });
    expect(h.fleet.get(h.id).pid).toBeUndefined();
    expect(h.fleet.effectiveExecutionStatus(h.id).runtimeVerified).toBe(false);

    const rotated = h.fleet.rotateCredential(h.id);
    expect(rotated.credential).not.toBe(h.credential);
    expect(rotated.restartRequired).toBe(false);
    h.fleet.start(h.id);
    await h.waitReady();
    expect(h.fleet.get(h.id).leaseId).not.toBe(oldLease);
    const params = { name: 'file_read', arguments: { path: 'sentinel.txt' } };
    const oldCredential = await h.rpc('tools/call', params, oldSession);
    expect(oldCredential.status).toBe(401);
    expect(oldCredential.body).not.toContain('authorized disposable workspace');
    const oldSessionNewCredential = await h.rpc('tools/call', params, oldSession, rotated.credential);
    expect(oldSessionNewCredential.status).toBe(404);
    expect(oldSessionNewCredential.body).not.toContain('authorized disposable workspace');
    const fresh = await h.connect(rotated.credential);
    const read = await fresh.client.callTool({ name: 'file_read', arguments: { path: 'sentinel.txt' } });
    expect(read.isError).not.toBe(true);
    expect(JSON.stringify(read)).toContain('authorized disposable workspace');
  });
});
