import { existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ErrorCode } from '@modelcontextprotocol/sdk/types.js';
import { AuditLog } from '../../src/audit/audit-log.js';
import type { ToolPrincipal, ToolResult } from '../../src/core/types.js';
import { McpTaskManager } from '../../src/server/mcp-task-manager.js';
import type { ToolRegistry } from '../../src/tools/registry.js';

const roots: string[] = [];
const owner: ToolPrincipal = { id: 'agent:owner', role: 'agent', authMode: 'stdio' };
const stranger: ToolPrincipal = { id: 'agent:stranger', role: 'agent', authMode: 'stdio' };

function root(): string {
  const value = mkdtempSync(join(tmpdir(), 'folderforge-mcp-task-'));
  roots.push(value);
  return value;
}

function registry(
  call: (
    args: Record<string, unknown>,
    signal: AbortSignal,
    reportProgress?: (progress: number, total?: number, message?: string) => Promise<void>,
  ) => Promise<ToolResult>,
): ToolRegistry {
  return {
    get: vi.fn((name: string) =>
      name === 'demo'
        ? {
            name: 'demo',
            description: 'demo',
            audience: 'agent',
            inputSchema: { type: 'object' },
            outputSchema: { type: 'object' },
          }
        : undefined,
    ),
    callAgent: vi.fn(
      async (
        _name: string,
        args: Record<string, unknown>,
        control: { signal: AbortSignal; reportProgress?: (progress: number, total?: number, message?: string) => Promise<void> },
      ) => call(args, control.signal, control.reportProgress),
    ),
  } as unknown as ToolRegistry;
}

async function terminal(
  manager: McpTaskManager,
  taskId: string,
  principal: ToolPrincipal = owner,
): Promise<ReturnType<McpTaskManager['get']>> {
  const deadline = Date.now() + 3000;
  while (Date.now() < deadline) {
    const task = manager.get(taskId, principal);
    if (['completed', 'failed', 'cancelled'].includes(task.status)) return task;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error(`Task ${taskId} did not reach a terminal status.`);
}

afterEach(() => {
  vi.useRealTimers();
  for (const value of roots.splice(0)) rmSync(value, { recursive: true, force: true });
});

describe('McpTaskManager', () => {
  it('persists a redacted bounded result and emits lifecycle notifications', async () => {
    const project = root();
    const notifications: string[] = [];
    const manager = new McpTaskManager(
      project,
      (text) => text.replaceAll('secret-token', '[REDACTED]'),
      new AuditLog(project),
    );
    const tools = registry(async (_args, _signal, progress) => {
      await progress?.(1, 2, 'halfway secret-token');
      return { ok: true, data: { value: 'secret-token', done: true } };
    });

    const created = await manager.createToolTask({
      registry: tools,
      principal: owner,
      tool: 'demo',
      args: { apiKey: 'secret-token' },
      notify: async (task) => {
        notifications.push(`${task.status}:${task.statusMessage ?? ''}`);
      },
    });
    const completed = await terminal(manager, created.taskId);
    expect(completed.status).toBe('completed');
    expect(manager.result(created.taskId, owner).result).toEqual({
      ok: true,
      data: { value: '[REDACTED]', done: true },
    });
    expect(notifications.some((entry) => entry.startsWith('working:'))).toBe(true);
    expect(notifications.some((entry) => entry.startsWith('completed:'))).toBe(true);

    const taskFile = join(
      project,
      '.folderforge',
      'mcp-tasks',
      readdirSync(join(project, '.folderforge', 'mcp-tasks'))[0]!,
    );
    const persisted = readFileSync(taskFile, 'utf8');
    expect(persisted).not.toContain('secret-token');
    expect(persisted).toContain('[REDACTED]');
    expect(persisted).toMatch(/"argsSha256": "[a-f0-9]{64}"/);
  });

  it('permits new tasks with a retained history exceeding the former record count cap', async () => {
    const project = root();
    const directory = join(project, '.folderforge', 'mcp-tasks');
    mkdirSync(directory, { recursive: true });
    const now = new Date().toISOString();
    for (let index = 0; index < 1000; index += 1) {
      const taskId = `task_history_${index}`;
      writeFileSync(join(directory, `${taskId}.json`), JSON.stringify({
        schemaVersion: 1,
        task: { taskId, status: 'completed', ttl: 60_000, createdAt: now, lastUpdatedAt: now, pollInterval: 1000 },
        ownerId: owner.id, tool: 'demo', argsSha256: '0'.repeat(64),
        argsSummary: {}, hasOutputSchema: false, result: { ok: true },
      }));
    }
    const manager = new McpTaskManager(project, (text) => text, new AuditLog(project));
    const created = await manager.createToolTask({
      registry: registry(async () => ({ ok: true })),
      principal: owner, tool: 'demo', args: {},
    });
    expect(await terminal(manager, created.taskId)).toMatchObject({ status: 'completed' });
    expect(manager.get('task_history_0', owner)).toMatchObject({ status: 'completed' });
    expect(() => manager.get('task_history_0', stranger)).toThrow(/not owned/i);
    let count = 0;
    let cursor: string | undefined;
    do {
      const page = manager.list(owner, cursor);
      count += page.tasks.length;
      cursor = page.nextCursor;
    } while (cursor);
    expect(count).toBe(1001);
  });

  it('binds task status, result, and cancellation to the creating principal', async () => {
    const project = root();
    const manager = new McpTaskManager(project, (text) => text, new AuditLog(project));
    const tools = registry(async () => ({ ok: true, data: { ok: true } }));
    const created = await manager.createToolTask({
      registry: tools,
      principal: owner,
      tool: 'demo',
      args: {},
    });
    await terminal(manager, created.taskId);

    expect(() => manager.get(created.taskId, stranger)).toThrow(/not owned/i);
    expect(() => manager.result(created.taskId, stranger)).toThrow(/not owned/i);
    await expect(manager.cancel(created.taskId, stranger)).rejects.toThrow(/not owned/i);
    await expect(manager.cancel(created.taskId, owner)).rejects.toMatchObject({
      code: ErrorCode.InvalidParams,
    });
    expect(manager.list(stranger).tasks).toEqual([]);
  });

  it('marks an oversized persisted result as failed instead of completed', async () => {
    const project = root();
    const manager = new McpTaskManager(project, (text) => text, new AuditLog(project));
    const tools = registry(async () => ({ ok: true, data: { payload: 'x'.repeat(1_100_000) } }));
    const created = await manager.createToolTask({
      registry: tools,
      principal: owner,
      tool: 'demo',
      args: {},
    });

    expect(await terminal(manager, created.taskId)).toMatchObject({
      status: 'failed',
      statusMessage: expect.stringMatching(/exceeded/i),
    });
    expect(manager.result(created.taskId, owner).result).toMatchObject({
      ok: false,
      data: { truncated: true },
    });
  });

  it('cancels a running governed call through its AbortSignal', async () => {
    const project = root();
    const manager = new McpTaskManager(project, (text) => text, new AuditLog(project));
    const tools = registry(
      async (_args, signal) =>
        new Promise<ToolResult>((resolve) => {
          signal.addEventListener(
            'abort',
            () => resolve({ ok: false, error: 'handler observed cancellation' }),
            { once: true },
          );
        }),
    );
    const created = await manager.createToolTask({
      registry: tools,
      principal: owner,
      tool: 'demo',
      args: {},
    });

    const cancelled = await manager.cancel(created.taskId, owner);
    expect(cancelled.status).toBe('cancelled');
    expect(manager.result(created.taskId, owner).result).toEqual({
      ok: false,
      error: 'Task cancelled by caller.',
    });
  });

  it('does not dispatch a cancelled call after the initial notification resumes', async () => {
    const project = root();
    const manager = new McpTaskManager(project, (text) => text, new AuditLog(project));
    const gate = new Deferred();
    const sentinel = join(project, 'dispatched');
    const created = await manager.createToolTask({
      registry: registry(async () => {
        writeFileSync(sentinel, 'dispatched');
        return { ok: true };
      }),
      principal: owner, tool: 'demo', args: {},
      notify: () => gate.promise,
    });

    await manager.cancel(created.taskId, owner);
    gate.release();
    await nextTurn();

    expect(existsSync(sentinel)).toBe(false);
    expect(manager.get(created.taskId, owner).status).toBe('cancelled');
    expect(manager.result(created.taskId, owner).result.ok).toBe(false);
  });

  it('does not dispatch a call whose task expired during the initial notification', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const project = root();
    const manager = new McpTaskManager(project, (text) => text, new AuditLog(project));
    const gate = new Deferred();
    const sentinel = join(project, 'dispatched');
    const created = await manager.createToolTask({
      registry: registry(async () => {
        writeFileSync(sentinel, 'dispatched');
        return { ok: true };
      }),
      principal: owner, tool: 'demo', args: {}, ttl: 60_000,
      notify: () => gate.promise,
    });

    vi.setSystemTime(Date.now() + 60_001);
    gate.release();
    await nextTurn();

    expect(existsSync(sentinel)).toBe(false);
    expect(() => manager.get(created.taskId, owner)).toThrow(/not found/i);
    expect(readdirSync(join(project, '.folderforge', 'mcp-tasks'))).toEqual([]);
  });

  it.each([false, true])('does not resurrect expired tasks on late progress and completion (handler rejects=%s)', async (rejects) => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const project = root();
    const manager = new McpTaskManager(project, (text) => text, new AuditLog(project));
    const gate = new Deferred();
    const started = new Deferred();
    const notifications: string[] = [];
    let observedSignal: AbortSignal | undefined;
    const created = await manager.createToolTask({
      registry: registry(async (_args, signal, progress) => {
        observedSignal = signal;
        started.release();
        await gate.promise;
        await progress?.(1, 1, 'late progress');
        if (rejects) throw new Error('late failure');
        return { ok: true };
      }),
      principal: owner, tool: 'demo', args: {}, ttl: 60_000,
      notify: async (task) => { notifications.push(task.statusMessage ?? ''); },
    });

    await started.promise;
    vi.setSystemTime(Date.now() + 60_001);
    expect(manager.list(owner).tasks).toEqual([]);
    expect(observedSignal?.aborted).toBe(true);
    gate.release();
    await nextTurn();

    expect(readdirSync(join(project, '.folderforge', 'mcp-tasks'))).toEqual([]);
    expect(notifications).toEqual(['Running demo']);
    expect(() => manager.get(created.taskId, owner)).toThrow(/not found/i);
    const restarted = new McpTaskManager(project, (text) => text, new AuditLog(project));
    expect(restarted.list(owner).tasks).toEqual([]);
  });

  it.each([false, true])('discards late completion without requiring a prior expiry cleanup (handler rejects=%s)', async (rejects) => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const project = root();
    const manager = new McpTaskManager(project, (text) => text, new AuditLog(project));
    const gate = new Deferred();
    const started = new Deferred();
    const notifications: string[] = [];
    let observedSignal: AbortSignal | undefined;
    const created = await manager.createToolTask({
      registry: registry(async (_args, signal) => {
        observedSignal = signal;
        started.release();
        await gate.promise;
        if (rejects) throw new Error('late failure');
        return { ok: true };
      }),
      principal: owner, tool: 'demo', args: {}, ttl: 60_000,
      notify: async (task) => { notifications.push(task.statusMessage ?? ''); },
    });

    await started.promise;
    vi.setSystemTime(Date.now() + 60_001);
    gate.release();
    await nextTurn();

    // No manager operation has triggered expiry cleanup. The late result itself
    // must trigger expiration rather than refresh the persisted record's TTL.
    expect(readdirSync(join(project, '.folderforge', 'mcp-tasks'))).toEqual([]);
    expect(observedSignal?.aborted).toBe(true);
    expect(notifications).toEqual(['Running demo']);
    expect(() => manager.get(created.taskId, owner)).toThrow(/not found/i);
  });

  it('does not cancel or renew a task after its persisted lifetime expires', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const project = root();
    const manager = new McpTaskManager(project, (text) => text, new AuditLog(project));
    const gate = new Deferred();
    const created = await manager.createToolTask({
      registry: registry(async () => ({ ok: true })),
      principal: owner, tool: 'demo', args: {}, ttl: 60_000,
      notify: () => gate.promise,
    });

    vi.setSystemTime(Date.now() + 60_001);
    try {
      await expect(manager.cancel(created.taskId, owner)).rejects.toThrow(/not found/i);
    } finally {
      gate.release();
      await nextTurn();
    }
    expect(readdirSync(join(project, '.folderforge', 'mcp-tasks'))).toEqual([]);
  });

  it.each(['working', 'input_required'] as const)('discards expired persisted %s tasks on restart without renewing or replaying', (status) => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const project = root();
    const directory = join(project, '.folderforge', 'mcp-tasks');
    mkdirSync(directory, { recursive: true });
    const taskId = 'task_expired_restart';
    const expired = new Date(Date.now() - 60_001).toISOString();
    const taskFile = join(directory, `${taskId}.json`);
    writeFileSync(taskFile, JSON.stringify({
      schemaVersion: 1,
      task: {
        taskId, status, ttl: 60_000,
        createdAt: expired, lastUpdatedAt: expired, pollInterval: 1000,
      },
      ownerId: owner.id, tool: 'demo', argsSha256: '0'.repeat(64),
      argsSummary: {}, hasOutputSchema: false,
    }));

    const manager = new McpTaskManager(project, (text) => text, new AuditLog(project));
    expect(existsSync(taskFile)).toBe(false);
    expect(manager.list(owner).tasks).toEqual([]);
    expect(() => manager.get(taskId, owner)).toThrow(/not found/i);
  });

  it.each(['working', 'input_required'] as const)('fails unexpired persisted %s tasks on restart instead of replaying uncertain calls', (status) => {
    const project = root();
    const directory = join(project, '.folderforge', 'mcp-tasks');
    mkdirSync(directory, { recursive: true });
    const taskId = 'task_restart';
    const now = new Date().toISOString();
    writeFileSync(
      join(directory, `${taskId}.json`),
      JSON.stringify({
        schemaVersion: 1,
        task: {
          taskId,
          status,
          ttl: 60_000,
          createdAt: now,
          lastUpdatedAt: now,
          pollInterval: 1000,
        },
        ownerId: owner.id,
        tool: 'demo',
        argsSha256: '0'.repeat(64),
        argsSummary: {},
        hasOutputSchema: false,
      }),
    );

    const manager = new McpTaskManager(project, (text) => text, new AuditLog(project));
    expect(manager.get(taskId, owner)).toMatchObject({
      status: 'failed',
      statusMessage: expect.stringMatching(/not replayed/i),
    });
    expect(manager.result(taskId, owner).result.error).toMatch(/does not replay uncertain tool calls/i);
  });
});

class Deferred {
  release!: () => void;
  readonly promise = new Promise<void>((resolve) => { this.release = resolve; });
}

function nextTurn(): Promise<void> {
  return new Promise((resolve) => setImmediate(resolve));
}
