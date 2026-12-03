import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import type { Server as HttpServer } from 'node:http';
import { createServer, type Server as TcpServer, type Socket } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { PNG } from 'pngjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { credentialPrincipalId, withExecutionContext } from '../../src/core/principal.js';
import type { ToolPrincipal } from '../../src/core/types.js';
import { Container } from '../../src/runtime/container.js';
import { defaultConfig } from '../../src/runtime/config.js';
import { createMcpServer } from '../../src/server/mcp-server.js';
import { startHttpTransport } from '../../src/server/transports/http.js';
import { buildRegistry } from '../../src/tools/index.js';

interface BridgeRequest {
  id: number;
  op: string;
  params: Record<string, unknown>;
}
type BridgeResponse = { ok: true; data: unknown } | { ok: false; error: string; data?: unknown };

const image = new PNG({ width: 2, height: 3 });
image.data.fill(127);
const png = PNG.sync.write(image);
const pngBase64 = png.toString('base64');

const cleanups: Array<() => Promise<void> | void> = [];
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

/**
 * Real authenticated Node MCP SDK, ToolRegistry, readonly Observe policy and
 * TCP transport. Only the unavailable native Godot process is substituted.
 * This fixture cannot certify native pixels, display or external chat-web.
 */
async function withBridge(reply: (request: BridgeRequest, root: string) => BridgeResponse) {
  const root = mkdtempSync(join(tmpdir(), 'ff-game-screenshot-sdk-'));
  cleanups.push(() => rmSync(root, { recursive: true, force: true }));
  const requests: BridgeRequest[] = [];
  const sockets = new Set<Socket>();
  const bridge: TcpServer = createServer((socket) => {
    sockets.add(socket);
    socket.on('close', () => sockets.delete(socket));
    socket.on('error', () => socket.destroy());
    socket.setEncoding('utf8');
    let buffer = '';
    socket.on('data', (chunk: string) => {
      buffer += chunk;
      const nl = buffer.indexOf('\n');
      if (nl < 0) return;
      socket.removeAllListeners('data');
      const request = JSON.parse(buffer.slice(0, nl)) as BridgeRequest;
      requests.push(request);
      socket.end(JSON.stringify({ id: request.id, ...reply(request, root) }) + '\n');
    });
  });
  cleanups.push(async () => {
    for (const socket of sockets) socket.destroy();
    if (bridge.listening) await new Promise<void>((resolve) => bridge.close(() => resolve()));
  });
  await new Promise<void>((resolve, reject) => {
    bridge.once('error', reject);
    bridge.listen(0, '127.0.0.1', resolve);
  });
  const bridgeAddress = bridge.address();
  if (!bridgeAddress || typeof bridgeAddress === 'string') throw new Error('Expected TCP address');

  const config = defaultConfig(root);
  config.policy.defaultMode = 'readonly';
  config.capsule.enforcement = 'remote';
  config.adapters = {
    ...config.adapters,
    godot: { enabled: true, godotPath: 'godot', editorPort: 6550, runtimePort: bridgeAddress.port },
  };
  const container = new Container(config);
  container.policy.setMode('readonly');
  const registry = buildRegistry(container);
  const token = 'game-screenshot-disposable-fixture';
  let principal: ToolPrincipal | undefined;
  const server: HttpServer = await startHttpTransport((auth) => {
    principal = withExecutionContext(auth, root);
    return createMcpServer(registry, { name: 'game-screenshot-sdk-fixture', version: '1', container, principal });
  }, {
    host: '127.0.0.1', port: 0, authMode: 'token', token,
    workspaceBinding: { root, currentRoot: () => container.projectRoot() },
  });
  cleanups.push(async () => {
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
      server.closeAllConnections?.();
    });
  });
  const httpAddress = server.address();
  if (!httpAddress || typeof httpAddress === 'string') throw new Error('Expected HTTP address');
  const client = new Client({ name: 'game-screenshot-sdk', version: '1' }, { capabilities: {} });
  cleanups.push(() => client.close());
  await client.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${httpAddress.port}/mcp`), {
    requestInit: { headers: { authorization: `Bearer ${token}` } },
  }));
  const screenshot = (await client.listTools()).tools.find(tool => tool.name === 'game_screenshot');
  expect(screenshot?.annotations?.readOnlyHint).toBe(true);
  expect(principal?.id).toBe(credentialPrincipalId(token));
  const sessionId = principal?.sessionId;
  if (!sessionId) throw new Error('Expected authenticated session context');
  container.capsules.create({
    workspaceRoot: root, principalId: credentialPrincipalId(token), sessionId,
    profile: 'observe', grantedScopes: ['group:game', 'group:artifact', 'group:file'],
  });
  const call = (name: string, args: Record<string, unknown> = {}) => client.callTool({ name, arguments: args });
  return { call, container, registry, root, requests };
}

describe('game screenshot MCP evidence (Golden B wire fixture)', () => {
  it('delivers one validated PNG image, parent artifact metadata and exact retrieved bytes under read-only authority', async () => {
    const sha256 = createHash('sha256').update(png).digest('hex');
    const artifactId = `art_${sha256}`;
    const spoofedId = `art_${'a'.repeat(64)}`;
    const f = await withBridge((request) => request.op === 'capture_screenshot'
      ? {
        ok: true,
        data: {
          pngBase64,
          width: 9, height: 9,
          path: 'user://unverified.png',
          artifact: { id: spoofedId, sha256: 'a'.repeat(64) },
        },
      }
      : { ok: true, data: { path: 'user://legacy.png' } });
    const result = await f.call('game_screenshot');
    expect(result.isError).not.toBe(true);
    expect(result.content).toEqual([
      expect.objectContaining({ type: 'text' }),
      { type: 'image', mimeType: 'image/png', data: pngBase64 },
    ]);
    const text = JSON.stringify(result.content.filter(block => block.type === 'text'));
    expect(text).toContain(artifactId);
    expect(text).not.toContain(pngBase64);
    expect(JSON.stringify(result.structuredContent ?? {})).not.toContain(pngBase64);
    expect(text).not.toContain(spoofedId);
    expect(text).not.toContain('user://unverified.png');
    const evidenceText = result.content[0];
    if (evidenceText?.type !== 'text') throw new Error('Expected text evidence');
    expect(JSON.parse(evidenceText.text)).toMatchObject({
      data: { artifact: { id: artifactId, sha256, width: 2, height: 3, bytes: png.length, mimeType: 'image/png' } },
    });
    expect(f.container.artifacts.metadata(artifactId)).toMatchObject({
      id: artifactId, sha256, mimeType: 'image/png', bytes: png.length, width: 2, height: 3,
    });
    const retrieved = await f.call('artifact_get', { id: artifactId, includeContent: true });
    expect(retrieved.isError).not.toBe(true);
    expect(retrieved.content).toContainEqual({ type: 'image', mimeType: 'image/png', data: pngBase64 });
    expect(f.requests).toEqual([{ id: expect.any(Number), op: 'capture_screenshot', params: {} }]);
  });

  it('refuses a legacy bridge without replaying its writing screenshot operation', async () => {
    const f = await withBridge((request) => request.op === 'screenshot'
      ? { ok: true, data: { path: 'user://folderforge_screenshot.png', width: 2, height: 3 } }
      : { ok: false, error: 'unknown op: capture_screenshot' });
    const result = await f.call('game_screenshot');
    expect(result.isError).toBe(true);
    expect(f.requests).toEqual([{ id: expect.any(Number), op: 'capture_screenshot', params: {} }]);
    expect(f.container.artifacts.stats().count).toBe(0);
  });

  it('rejects an explicit in-workspace path before any bridge request without granting a read-only file write', async () => {
    const f = await withBridge((request, root) => {
      // A legacy implementation would write to the requested path. Restrict
      // this simulation to this fixture's own pre-created sentinel.
      const output = join(root, 'sentinel.png');
      if (request.op === 'screenshot' && request.params.path === output) writeFileSync(output, 'unexpected write');
      return { ok: true, data: { path: output, width: 2, height: 3 } };
    });
    // Existing explicit-path behavior is intentionally rejected as a security
    // correction: the public LOW/read-only operation must not write that path.
    const path = join(f.root, 'sentinel.png');
    const blocked = join(f.root, 'blocked.txt');
    writeFileSync(path, 'unchanged');
    const negativeControl = await f.call('file_write', { path: blocked, content: 'forbidden' });
    expect(negativeControl.isError).toBe(true);
    expect(existsSync(blocked)).toBe(false);
    expect(f.registry.classifyCall('game_screenshot', { path })).toMatchObject({ risk: 'LOW', mutates: false });
    const result = await f.call('game_screenshot', { path });
    expect(f.requests).toEqual([]);
    expect(readFileSync(path, 'utf8')).toBe('unchanged');
    expect(result.isError).toBe(true);
    expect(f.container.artifacts.stats().count).toBe(0);
  });

  const malformed: Array<[string, unknown]> = [
    ['path-only success', { path: 'user://legacy.png', width: 2, height: 3 }],
    ['missing frame', null],
    ['non-string frame', { pngBase64: 123 }],
    ['noncanonical base64', { pngBase64: pngBase64 + '!' }],
    ['non-PNG bytes', { pngBase64: Buffer.from('not a PNG').toString('base64') }],
    ['PNG with invalid trailing bytes', { pngBase64: Buffer.concat([png, Buffer.from([0])]).toString('base64') }],
  ];
  it.each(malformed)('does not certify or persist %s', async (_name, frame) => {
    const f = await withBridge(() => ({ ok: true, data: frame }));
    const result = await f.call('game_screenshot');
    expect(result.isError).toBe(true);
    expect(result.content.filter(block => block.type === 'image')).toEqual([]);
    expect(f.container.artifacts.stats().count).toBe(0);
  });

  it('fails closed when no decode memory is available', async () => {
    const f = await withBridge(() => ({ ok: true, data: { pngBase64 } }));
    const memory = vi.spyOn(process, 'availableMemory').mockReturnValue(0);
    try {
      const result = await f.call('game_screenshot');
      expect(result.isError).toBe(true);
      expect(JSON.stringify(result)).toMatch(/available decode memory/);
      expect(result.content.filter(block => block.type === 'image')).toEqual([]);
      expect(f.container.artifacts.stats().count).toBe(0);
    } finally {
      memory.mockRestore();
    }
  });

  it('does not promote an image from an explicit capture failure', async () => {
    const f = await withBridge(() => ({ ok: false, error: 'viewport unavailable', data: { pngBase64 } }));
    const result = await f.call('game_screenshot');
    expect(result.isError).toBe(true);
    expect(result.content.filter(block => block.type === 'image')).toEqual([]);
    expect(JSON.stringify(result)).not.toContain(pngBase64);
    expect(f.container.artifacts.stats().count).toBe(0);
  });
});
