import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Server as HttpServer } from 'node:http';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { afterEach, describe, expect, it } from 'vitest';
import { withExecutionContext } from '../../src/core/principal.js';
import { defaultConfig } from '../../src/runtime/config.js';
import { Container } from '../../src/runtime/container.js';
import { createMcpServer } from '../../src/server/mcp-server.js';
import { startHttpTransport } from '../../src/server/transports/http.js';
import { buildRegistry } from '../../src/tools/index.js';

const roots: string[] = [];
const servers: HttpServer[] = [];
const clients: Client[] = [];

afterEach(async () => {
  for (const client of clients.splice(0)) await client.close();
  for (const server of servers.splice(0)) {
    await new Promise<void>(resolve => {
      server.close(() => resolve());
      server.closeAllConnections?.();
    });
  }
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('authenticated legacy MCP HTTP workspace binding', () => {
  it('denies a stale initialized session after an owner switches projects, and permits a fresh session', async () => {
    const parent = mkdtempSync(join(tmpdir(), 'ff-http-project-binding-'));
    roots.push(parent);
    const a = join(parent, 'a');
    const b = join(parent, 'b');
    mkdirSync(a);
    mkdirSync(b);
    writeFileSync(join(a, 'README.md'), 'Workspace A content');
    writeFileSync(join(b, 'README.md'), 'Workspace B content');

    const config = defaultConfig(a);
    config.workspace.allowedDirectories = [parent];
    config.policy.defaultMode = 'dev';
    const container = new Container(config);
    const registry = buildRegistry(container);
    const token = 'http-project-binding-fixture-token';
    const server = await startHttpTransport(
      // The same project context binding used by the production HTTP factory.
      principal => createMcpServer(registry, {
        name: 'ff-http-project-binding', version: '1.0.0', container,
        principal: withExecutionContext(principal, container.projectRoot()),
      }),
      { host: '127.0.0.1', port: 0, authMode: 'token', token },
    );
    servers.push(server);
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('HTTP fixture did not bind');
    const base = new URL(`http://127.0.0.1:${address.port}/mcp`);

    const unauthorized = await fetch(base, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
    });
    expect(unauthorized.status).toBe(401);
    await unauthorized.text();

    const connect = async () => {
      const client = new Client({ name: 'ff-project-binding-client', version: '1.0.0' }, { capabilities: {} });
      const transport = new StreamableHTTPClientTransport(base, {
        requestInit: { headers: { authorization: `Bearer ${token}` } },
      });
      clients.push(client);
      await client.connect(transport);
      expect(transport.sessionId).toBeTruthy();
      return { client, transport };
    };

    const original = await connect();
    const tools = await original.client.listTools();
    expect(tools.tools.map(tool => tool.name)).toEqual(expect.arrayContaining(['file_read', 'file_write']));
    const readA = await original.client.callTool({ name: 'file_read', arguments: { path: 'README.md' } });
    expect(readA.isError).not.toBe(true);
    expect(JSON.stringify(readA)).toContain('Workspace A content');

    expect(await registry.call('workspace_activate', { path: b }, {
      principal: { id: 'credential:owner-fixture', role: 'admin', authMode: 'token' },
    })).toMatchObject({ ok: true });
    expect(container.projectRoot()).toBe(b);

    const staleRead = await original.client.callTool({ name: 'file_read', arguments: { path: 'README.md' } });
    expect(staleRead.isError).toBe(true);
    expect(JSON.stringify(staleRead)).toContain('WORKSPACE_PRINCIPAL_SCOPE_MISMATCH');
    expect(JSON.stringify(staleRead)).not.toContain('Workspace B content');
    const staleWrite = await original.client.callTool({ name: 'file_write', arguments: { path: 'blocked.txt', content: 'forbidden' } });
    expect(staleWrite.isError).toBe(true);
    expect(JSON.stringify(staleWrite)).toContain('WORKSPACE_PRINCIPAL_SCOPE_MISMATCH');
    expect(JSON.stringify(staleWrite)).toContain('not_started');
    expect(existsSync(join(a, 'blocked.txt'))).toBe(false);
    expect(existsSync(join(b, 'blocked.txt'))).toBe(false);

    const fresh = await connect();
    expect(fresh.transport.sessionId).not.toBe(original.transport.sessionId);
    const readB = await fresh.client.callTool({ name: 'file_read', arguments: { path: 'README.md' } });
    expect(readB.isError).not.toBe(true);
    expect(JSON.stringify(readB)).toContain('Workspace B content');
  });
});
