import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import type { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { describe, expect, it, vi } from 'vitest';
import {
  McpResourceSubscriptions,
  McpResourceCatalog,
} from '../../src/server/mcp-resources.js';
import { withExecutionContext } from '../../src/core/principal.js';
import { defaultConfig } from '../../src/runtime/config.js';
import { Container } from '../../src/runtime/container.js';

describe('McpResourceSubscriptions', () => {
  it('emits resource-updated only when a subscribed resource fingerprint changes', async () => {
    let fingerprint = 'a';
    const sendResourceUpdated = vi.fn(async () => undefined);
    const server = { sendResourceUpdated } as unknown as Server;
    const catalog = {
      has: (uri: string) => uri === 'folderforge://test',
      fingerprint: async () => fingerprint,
      assertProjectContext: () => undefined,
      assertCurrentAuthority: async () => undefined,
    } as unknown as McpResourceCatalog;
    const subscriptions = new McpResourceSubscriptions(server, catalog, 10);

    try {
      await subscriptions.subscribe('folderforge://test');
      await new Promise((resolve) => setTimeout(resolve, 25));
      expect(sendResourceUpdated).not.toHaveBeenCalled();

      fingerprint = 'b';
      await vi.waitFor(() => expect(sendResourceUpdated).toHaveBeenCalledWith({ uri: 'folderforge://test' }));
      const count = sendResourceUpdated.mock.calls.length;
      await new Promise((resolve) => setTimeout(resolve, 25));
      expect(sendResourceUpdated).toHaveBeenCalledTimes(count);

      subscriptions.unsubscribe('folderforge://test');
      fingerprint = 'c';
      await new Promise((resolve) => setTimeout(resolve, 25));
      expect(sendResourceUpdated).toHaveBeenCalledTimes(count);
    } finally {
      subscriptions.dispose();
    }
  });

  it('allows subscriptions to all known resources beyond the former arbitrary count cap', async () => {
    const sendResourceUpdated = vi.fn(async () => undefined);
    const server = { sendResourceUpdated } as unknown as Server;
    const uris = Array.from({ length: 40 }, (_, index) => `folderforge://resource-${index}`);
    let fingerprint = 'before';
    const catalog = {
      has: (uri: string) => uris.includes(uri),
      fingerprint: async () => fingerprint,
      assertProjectContext: () => undefined,
      assertCurrentAuthority: async () => undefined,
    } as unknown as McpResourceCatalog;
    const subscriptions = new McpResourceSubscriptions(server, catalog, 10);
    try {
      for (const uri of uris) await subscriptions.subscribe(uri);
      fingerprint = 'after';
      await vi.waitFor(() => expect(sendResourceUpdated).toHaveBeenCalledTimes(40));
      expect(sendResourceUpdated).toHaveBeenCalledWith({ uri: uris.at(-1) });
    } finally {
      subscriptions.dispose();
    }
  });

  it('does not recreate a closed subscription timer after a pending fingerprint resolves', async () => {
    const sendResourceUpdated = vi.fn(async () => undefined);
    const server = { sendResourceUpdated } as unknown as Server;
    let finish!: (value: string) => void;
    const pending = new Promise<string>(resolve => { finish = resolve; });
    const fingerprint = vi.fn(() => pending);
    const catalog = {
      has: () => true,
      fingerprint,
      assertProjectContext: () => undefined,
      assertCurrentAuthority: async () => undefined,
    } as unknown as McpResourceCatalog;
    const subscriptions = new McpResourceSubscriptions(server, catalog, 10);
    vi.useFakeTimers();
    try {
      const subscribe = subscriptions.subscribe('folderforge://test');
      subscriptions.dispose();
      finish('late');
      await expect(subscribe).rejects.toThrow(/subscription.*closed/i);
      await vi.advanceTimersByTimeAsync(30);
      expect(fingerprint).toHaveBeenCalledTimes(1);
      expect(sendResourceUpdated).not.toHaveBeenCalled();
    } finally {
      subscriptions.dispose();
      vi.useRealTimers();
    }
  });

  it('rejects unknown resources before allocating a polling timer', async () => {
    const server = { sendResourceUpdated: vi.fn() } as unknown as Server;
    const catalog = {
      has: () => false,
      fingerprint: vi.fn(),
    } as unknown as McpResourceCatalog;
    const subscriptions = new McpResourceSubscriptions(server, catalog, 10);

    await expect(subscriptions.subscribe('folderforge://unknown')).rejects.toThrow(/unknown resource/i);
    subscriptions.dispose();
  });
});

function workspaceFixture() {
  const parent = mkdtempSync(join(tmpdir(), 'ff-resource-project-binding-'));
  const a = join(parent, 'project-a');
  const b = join(parent, 'project-b');
  mkdirSync(a);
  mkdirSync(b);
  execFileSync('git', ['init', '-q', '-b', 'main'], { cwd: a });
  const config = defaultConfig(a);
  config.workspace.allowedDirectories = [parent];
  const container = new Container(config);
  container.workspace.activate(b);
  container.workspace.setCurrent(a);
  const principal = withExecutionContext({ id: 'credential:resources', role: 'agent', authMode: 'token' }, a);
  const catalog = new McpResourceCatalog(container, container.mcpTasks, principal);
  return { parent, a, b, container, catalog };
}

const statusUri = 'folderforge://workspace/status';

async function activeName(catalog: McpResourceCatalog): Promise<string> {
  const { contents } = await catalog.read(statusUri);
  const content = contents[0];
  if (!content || !('text' in content)) throw new Error('Expected JSON resource text');
  return JSON.parse(content.text).current.name;
}

describe('Project-bound MCP resource authority', () => {
  it('refuses reading and fingerprinting mutable state after the authenticated project changes', async () => {
    const f = workspaceFixture();
    try {
      expect(await activeName(f.catalog)).toBe('project-a');
      f.container.workspace.setCurrent(f.b);
      await expect(f.catalog.read(statusUri)).rejects.toThrow(/WORKSPACE_PRINCIPAL_SCOPE_MISMATCH/);
      await expect(f.catalog.fingerprint(statusUri)).rejects.toThrow(/WORKSPACE_PRINCIPAL_SCOPE_MISMATCH/);
      // The local, unscoped catalog retains its multi-project behavior.
      const local = new McpResourceCatalog(f.container, f.container.mcpTasks, { id: 'local', role: 'agent', authMode: 'stdio' });
      expect(await activeName(local)).toBe('project-b');
      f.container.workspace.setCurrent(f.a);
      expect(await activeName(f.catalog)).toBe('project-a');
    } finally {
      rmSync(f.parent, { recursive: true, force: true });
    }
  });

  it('pins the selected project only for the lifetime of a finite asynchronous resource read', async () => {
    const f = workspaceFixture();
    try {
      const read = f.catalog.read('folderforge://git/status');
      // Workspace transition must be rejected while Git status is in flight.
      try {
        expect(() => f.container.workspace.setCurrent(f.b)).toThrow(/WORKSPACE_CONTEXT_BUSY/);
      } finally {
        expect(JSON.stringify(await read)).toContain('main');
      }
      expect(() => f.container.workspace.setCurrent(f.b)).not.toThrow();
    } finally {
      rmSync(f.parent, { recursive: true, force: true });
    }
  });

  it('suppresses stale project notifications without pinning an idle SSE subscription', async () => {
    const f = workspaceFixture();
    const sendResourceUpdated = vi.fn(async () => undefined);
    const server = { sendResourceUpdated } as unknown as Server;
    const subscriptions = new McpResourceSubscriptions(server, f.catalog, 10);
    vi.useFakeTimers();
    try {
      await subscriptions.subscribe(statusUri);
      // Idle subscriptions may not prevent legitimate owner selection changes.
      expect(() => f.container.workspace.setCurrent(f.b)).not.toThrow();
      await vi.advanceTimersByTimeAsync(30);
      expect(sendResourceUpdated).not.toHaveBeenCalled();
      f.container.workspace.setCurrent(f.a);
      f.container.workspace.deactivate(f.b);
      await vi.advanceTimersByTimeAsync(30);
      expect(sendResourceUpdated).toHaveBeenCalledWith({ uri: statusUri });
    } finally {
      subscriptions.dispose();
      vi.useRealTimers();
      rmSync(f.parent, { recursive: true, force: true });
    }
  });
});
