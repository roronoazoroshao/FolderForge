import { createServer, type Socket } from 'node:net';
import { describe, expect, it } from 'vitest';
import { GodotRuntime } from '../../packages/adapter-godot/src/runtime.js';

type ResponseLines = (id: number) => string[];

/** Real ephemeral TCP bridge: reply to the actual request's ID, then close. */
async function withBridge<T>(
  responseLines: ResponseLines,
  call: (runtime: GodotRuntime) => Promise<T>
): Promise<T> {
  const sockets = new Set<Socket>();
  const server = createServer((socket) => {
    sockets.add(socket);
    socket.on('close', () => sockets.delete(socket));
    // The adapter may close as soon as it receives its matching reply.
    socket.on('error', () => socket.destroy());
    socket.setEncoding('utf8');
    let buffer = '';
    socket.on('data', (chunk: string) => {
      buffer += chunk;
      const nl = buffer.indexOf('\n');
      if (nl < 0) return;
      socket.removeAllListeners('data');
      const request = JSON.parse(buffer.slice(0, nl)) as { id: number };
      socket.end(`${responseLines(request.id).join('\n')}\n`);
    });
  });

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  try {
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('Expected TCP address');
    return await call(new GodotRuntime({ runtimePort: address.port }));
  } finally {
    for (const socket of sockets) socket.destroy();
    await new Promise<void>((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
}

const malformedReplies: Array<[string, (id: number) => string]> = [
  ['malformed JSON', () => '{broken json'],
  ['missing ID', () => JSON.stringify({ ok: true, data: 'uncorrelated' })],
  ['wrong ID', (id) => JSON.stringify({ id: id + 1, ok: true, data: 'wrong' })],
  ['string ID', (id) => JSON.stringify({ id: String(id), ok: true })],
  ['missing ok', (id) => JSON.stringify({ id, data: 'ambiguous' })],
  ['non-boolean ok', (id) => JSON.stringify({ id, ok: 'false' })],
  ['array', () => '[]'],
  ['primitive', () => '"notice"'],
  ['null', () => 'null'],
];

describe('GodotRuntime response boundary', () => {
  it.each(malformedReplies)('rejects %s without a valid matching reply before EOF', async (_name, line) => {
    const result = await withBridge((id) => [line(id)], (runtime) => runtime.send('probe', {}, 2_000));
    expect(result).toEqual({ ok: false, error: expect.stringMatching(/connection closed before a response/) });
  });

  it.each(malformedReplies)('ignores %s before a valid response with the exact request ID', async (_name, line) => {
    const result = await withBridge(
      (id) => [line(id), JSON.stringify({ id, ok: true, data: { marker: 'matched' } })],
      (runtime) => runtime.send('probe', {}, 2_000)
    );
    expect(result).toEqual({ ok: true, data: { marker: 'matched' } });
  });

  it('preserves a matching success with absent data as null', async () => {
    const result = await withBridge((id) => [JSON.stringify({ id, ok: true })], (runtime) => runtime.getUi());
    expect(result).toEqual({ ok: true, data: null });
  });

  it('preserves a matching explicit failure with text error', async () => {
    const result = await withBridge(
      (id) => [JSON.stringify({ id, ok: false, error: 'bridge denied' })],
      (runtime) => runtime.getUi()
    );
    expect(result).toEqual({ ok: false, error: 'bridge denied' });
  });

  it('uses a structured text error if a matching failure has a malformed error field', async () => {
    const result = await withBridge(
      (id) => [JSON.stringify({ id, ok: false, error: { message: 'not text' } })],
      (runtime) => runtime.getUi()
    );
    expect(result).toEqual({ ok: false, error: 'Godot runtime op failed: get_ui' });
  });

  it('does not report the game running from an uncorrelated ping reply', async () => {
    expect(await withBridge(() => ['{"ok":true}'], (runtime) => runtime.isRunning())).toBe(false);
  });

  it('reports the game running from a matching explicit ping success', async () => {
    expect(await withBridge((id) => [JSON.stringify({ id, ok: true })], (runtime) => runtime.isRunning())).toBe(true);
  });
});
