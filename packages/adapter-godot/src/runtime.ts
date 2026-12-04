import { Socket } from 'node:net';
import type { GodotAdapterConfig } from './types.js';

/**
 * Godot runtime-bridge adapter (Step 3 - RUN channel).
 *
 * This is the **RUN channel** of the Godot integration: it talks to a small
 * GDScript autoload ("runtime bridge") running *inside the live game* over a
 * line-delimited JSON TCP protocol. It is how the runtime read tier
 * (scene-tree inspection, performance metrics, logs/errors, eval, ...) reaches
 * the running process - the headless CLI channel cannot see runtime state.
 *
 * Wire protocol (newline-delimited JSON, one object per line):
 *   request : {"id": <n>, "op": "<name>", "params": { ... }}\n
 *   response: {"id": <n>, "ok": true,  "data": { ... }}\n
 *          or {"id": <n>, "ok": false, "error": "<message>"}\n
 *
 * Design notes:
 *  - "Is the game running?" is a normal, recoverable state. A refused/closed
 *    connection returns a structured, actionable error (start the game with the
 *    FolderForge runtime bridge autoload enabled) instead of throwing.
 *  - One short-lived connection per call keeps the adapter stateless and robust:
 *    construction is cheap and there is no reconnect/queue bookkeeping to leak.
 *  - The bridge (GDScript addon, shipped separately) owns the semantics of each
 *    op; this adapter only frames requests and surfaces typed results.
 */

export interface GodotRuntimeResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

interface BridgeResponse {
  id: number;
  ok: boolean;
  data?: unknown;
  error?: unknown;
}

function isMatchingResponse(value: unknown, id: number): value is BridgeResponse {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const response = value as Record<string, unknown>;
  return response.id === id && typeof response.ok === 'boolean';
}

const DEFAULT_HOST = '127.0.0.1';
const DEFAULT_TIMEOUT_MS = 10_000;
// Bound each wire frame (excluding the newline) on both request and response.
// Incoming bytes are checked before decoding/parsing; outgoing JSON is checked
// before connecting. This permits an existing 20 MiB PNG capture plus base64
// and JSON overhead. It is a per-message integrity guard, not a usage quota.
const MAX_FRAME_BYTES = 32 * 1024 * 1024;

export class GodotRuntime {
  private readonly host: string;
  private readonly port: number;

  constructor(
    config: Pick<GodotAdapterConfig, 'runtimePort'>,
    host: string = DEFAULT_HOST,
  ) {
    this.host = host;
    this.port = config.runtimePort;
  }

  /** True if a runtime bridge replies to ping with a matching explicit success. */
  async isRunning(): Promise<boolean> {
    const res = await this.send('ping', {}, 2_000);
    return res.ok;
  }

  // -- runtime read tier (Step 3) --------------------------------------------

  /** Snapshot the live scene tree (optionally bounded by depth). */
  getSceneTree(maxDepth?: number): Promise<GodotRuntimeResult<unknown>> {
    return this.send('get_scene_tree', maxDepth === undefined ? {} : { maxDepth });
  }

  /** Inspect a single node's class, properties, and children by NodePath. */
  getNodeInfo(path: string): Promise<GodotRuntimeResult<unknown>> {
    return this.send('get_node_info', { path });
  }

  /** Snapshot the live Control/UI tree. */
  getUi(): Promise<GodotRuntimeResult<unknown>> {
    return this.send('get_ui', {});
  }

  /** Performance metrics (fps, frame time, memory, object/node counts, ...). */
  performance(): Promise<GodotRuntimeResult<unknown>> {
    return this.send('performance', {});
  }

  /** Pause or resume the running game (transient, reversible -> MEDIUM). */
  pause(paused: boolean): Promise<GodotRuntimeResult<unknown>> {
    return this.send('pause', { paused });
  }

  /** Ask the game to advance/idle for `seconds` and acknowledge. */
  wait(seconds: number): Promise<GodotRuntimeResult<unknown>> {
    return this.send('wait', { seconds });
  }

  /** List node paths currently in a SceneTree group. */
  getNodesInGroup(group: string): Promise<GodotRuntimeResult<unknown>> {
    return this.send('get_nodes_in_group', { group });
  }

  /** Find node paths whose class matches `className`. */
  findNodesByClass(className: string): Promise<GodotRuntimeResult<unknown>> {
    return this.send('find_nodes_by_class', { className });
  }

  /** Drain the captured engine error buffer. */
  getErrors(): Promise<GodotRuntimeResult<unknown>> {
    return this.send('get_errors', {});
  }

  /** Tail the captured engine log (optionally the last `lines`). */
  getLogs(lines?: number): Promise<GodotRuntimeResult<unknown>> {
    return this.send('get_logs', lines === undefined ? {} : { lines });
  }

  /** Evaluate an arbitrary GDScript expression in the running game (CRITICAL). */
  evaluate(code: string): Promise<GodotRuntimeResult<unknown>> {
    return this.send('eval', { code });
  }

  // -- transport -------------------------------------------------------------

  /**
   * Open a short-lived TCP connection, send one request line, and resolve with
   * the first matching response line. Connection/timeout failures resolve to a
   * structured "not running" error rather than rejecting.
   */
  send(
    op: string,
    params: Record<string, unknown>,
    timeoutMs: number = DEFAULT_TIMEOUT_MS
  ): Promise<GodotRuntimeResult<unknown>> {
    const id = Math.floor(Math.random() * 1e9);
    let request: string;
    try {
      request = JSON.stringify({ id, op, params });
    } catch {
      // Serialize before the connection callback so malformed params cannot
      // throw asynchronously or leak their contents into a runtime error.
      return Promise.resolve({ ok: false, error: 'Could not serialize Godot runtime request' });
    }
    if (Buffer.byteLength(request, 'utf8') > MAX_FRAME_BYTES) {
      return Promise.resolve({ ok: false, error: `Godot runtime request frame exceeds ${MAX_FRAME_BYTES} bytes (${op})` });
    }

    return new Promise((resolvePromise) => {
      const socket = new Socket();
      let frame = Buffer.alloc(0);
      let frameBytes = 0;
      const decoder = new TextDecoder('utf-8', { fatal: true });
      let settled = false;

      const finish = (res: GodotRuntimeResult<unknown>): void => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        socket.destroy();
        resolvePromise(res);
      };

      const timer = setTimeout(
        () => finish({ ok: false, error: `Godot runtime request timed out: ${op}` }),
        timeoutMs
      );

      socket.on('connect', () => {
        socket.write(`${request}\n`);
      });

      socket.on('data', (chunk: Buffer) => {
        if (settled) return;
        let offset = 0;
        while (offset < chunk.length) {
          const nl = chunk.indexOf(0x0a, offset);
          const end = nl === -1 ? chunk.length : nl;
          const needed = frameBytes + end - offset;
          if (needed > MAX_FRAME_BYTES) {
            finish({ ok: false, error: `Godot runtime response frame exceeds ${MAX_FRAME_BYTES} bytes (${op})` });
            return;
          }
          if (needed > frame.length) {
            // Geometric growth avoids repeatedly copying an entire partial
            // response on each TCP chunk; allocated capacity stays bounded.
            const grown = Buffer.allocUnsafe(Math.min(MAX_FRAME_BYTES, Math.max(4096, needed, frame.length * 2)));
            frame.copy(grown, 0, 0, frameBytes);
            frame = grown;
          }
          chunk.copy(frame, frameBytes, offset, end);
          frameBytes = needed;
          if (nl === -1) return; // incomplete frames never reach the parser
          offset = nl + 1;
          const bytes = frame.subarray(0, frameBytes);
          frameBytes = 0;
          let msg: unknown;
          try {
            const line = decoder.decode(bytes).trim();
            if (!line) continue;
            msg = JSON.parse(line);
          } catch {
            continue; // ignore malformed UTF-8/JSON, not replacement characters
          }
          // Only a response with the exact request ID and an explicit boolean
          // outcome can settle the operation. This is correlation, not authentication.
          if (!isMatchingResponse(msg, id)) continue;
          if (msg.ok === false) {
            finish({
              ok: false,
              error: typeof msg.error === 'string' ? msg.error : `Godot runtime op failed: ${op}`,
            });
          } else {
            finish({ ok: true, data: msg.data ?? null });
          }
          return;
        }
      });

      socket.on('error', () => {
        finish({
          ok: false,
          error:
            `No running Godot game found on ${this.host}:${this.port}. Start the game ` +
            `with the FolderForge runtime bridge autoload enabled, then retry.`,
        });
      });

      socket.on('close', () => {
        finish({
          ok: false,
          error:
            `Godot runtime connection closed before a response (${op}). Is the game ` +
            `still running with the runtime bridge enabled?`,
        });
      });

      socket.connect(this.port, this.host);
    });
  }
}
