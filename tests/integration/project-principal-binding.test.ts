import { afterEach, describe, expect, it, vi } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { agentPrincipalFromCredential, withExecutionContext } from '../../src/core/principal.js';
import type { ToolPrincipal } from '../../src/core/types.js';
import { Container } from '../../src/runtime/container.js';
import { defaultConfig } from '../../src/runtime/config.js';
import { buildRegistry } from '../../src/tools/index.js';

const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

const owner: ToolPrincipal = { id: 'credential:owner', role: 'admin', authMode: 'token' };

function setup() {
  const parent = mkdtempSync(join(tmpdir(), 'ff-project-binding-'));
  roots.push(parent);
  const a = join(parent, 'a');
  const b = join(parent, 'b');
  mkdirSync(a);
  mkdirSync(b);
  writeFileSync(join(a, 'README.md'), 'Project A');
  writeFileSync(join(b, 'README.md'), 'Project B');
  const config = defaultConfig(a);
  config.workspace.allowedDirectories = [parent];
  config.policy.defaultMode = 'dev';
  const container = new Container(config);
  const registry = buildRegistry(container);
  return { parent, a, b, container, registry };
}

function remote(mode: 'token' | 'oauth', root: string): ToolPrincipal {
  const principal: ToolPrincipal = mode === 'token'
    ? agentPrincipalFromCredential('fixture-token')
    : {
        id: 'oauth:fixture', role: 'agent', authMode: 'oauth',
        readScope: 'read', writeScope: 'write', scopes: ['read', 'write'],
      };
  return withExecutionContext(principal, root, 'fixture-session');
}

describe('authenticated project-bound agent dispatch', () => {
  it.each(['token', 'oauth'] as const)('rejects stale %s project context before file reads or writes', async mode => {
    const { a, b, container, registry } = setup();
    const principal = remote(mode, a);
    expect(await registry.callAgent('file_read', { path: 'README.md' }, { principal }))
      .toMatchObject({ ok: true, data: { content: 'Project A' } });
    expect(await registry.call('workspace_activate', { path: b }, { principal: owner })).toMatchObject({ ok: true });
    expect(container.projectRoot()).toBe(b);
    const denied = { ok: false, error: expect.stringContaining('WORKSPACE_PRINCIPAL_SCOPE_MISMATCH') };
    expect(await registry.callAgent('file_read', { path: 'README.md' }, { principal })).toMatchObject(denied);
    expect(await registry.callAgent('file_write', { path: 'blocked.txt', content: 'forbidden' }, { principal }))
      .toMatchObject({ ...denied, execution: 'not_started' });
    expect(existsSync(join(b, 'blocked.txt'))).toBe(false);
    expect(container.audit.recent(10)).toEqual(expect.arrayContaining([expect.objectContaining({
      type: 'policy_deny', summary: expect.stringContaining('WORKSPACE_PRINCIPAL_SCOPE_MISMATCH'),
      detail: expect.objectContaining({ projectId: principal.projectId }),
    })]));
    const fresh = remote(mode, b);
    expect(await registry.callAgent('file_read', { path: 'README.md' }, { principal: fresh }))
      .toMatchObject({ ok: true, data: { content: 'Project B' } });
    expect(await registry.call('workspace_switch', { path: a }, { principal: owner })).toMatchObject({ ok: true });
    expect(await registry.callAgent('file_read', { path: 'README.md' }, { principal }))
      .toMatchObject({ ok: true, data: { content: 'Project A' } });
  });

  it('fails closed if active project changes between policy check and dispatch', async () => {
    const { a, b, container, registry } = setup();
    const principal = remote('token', a);
    const original = container.policy.evaluate.bind(container.policy);
    const policy = vi.spyOn(container.policy, 'evaluate').mockImplementationOnce((...args) => {
      const decision = original(...args);
      container.workspace.activate(b);
      return decision;
    });
    try {
      expect(await registry.callAgent('file_write', { path: 'blocked.txt', content: 'forbidden' }, { principal }))
        .toMatchObject({ ok: false, error: expect.stringContaining('WORKSPACE_PRINCIPAL_SCOPE_MISMATCH'), execution: 'not_started' });
      expect(existsSync(join(a, 'blocked.txt'))).toBe(false);
      expect(existsSync(join(b, 'blocked.txt'))).toBe(false);
    } finally {
      policy.mockRestore();
    }
  });

  it.skipIf(process.platform === 'win32')('accepts an equivalent canonical workspace alias', async () => {
    const { parent, a, registry } = setup();
    const alias = join(parent, 'alias');
    symlinkSync(a, alias, 'dir');
    const principal = remote('token', alias);
    expect(await registry.callAgent('file_read', { path: 'README.md' }, { principal }))
      .toMatchObject({ ok: true, data: { content: 'Project A' } });
  });

  it('preserves owner and unscoped direct registry multi-project operations', async () => {
    const { a, b, registry } = setup();
    const unscoped = agentPrincipalFromCredential('unscoped-fixture');
    expect(await registry.call('workspace_activate', { path: b }, { principal: owner })).toMatchObject({ ok: true });
    expect(await registry.callAgent('file_read', { path: 'README.md' }, { principal: unscoped }))
      .toMatchObject({ ok: true, data: { content: 'Project B' } });
    expect(await registry.call('workspace_switch', { path: a })).toMatchObject({ ok: true });
    expect(await registry.call('file_read', { path: 'README.md' })).toMatchObject({ ok: true, data: { content: 'Project A' } });
  });
});
