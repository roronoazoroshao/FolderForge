import { afterEach, describe, expect, it } from 'vitest';
import { lstatSync, mkdirSync, mkdtempSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { agentPrincipalFromCredential, withExecutionContext } from '../../src/core/principal.js';
import type { ToolCallControl } from '../../src/core/types.js';
import { Container } from '../../src/runtime/container.js';
import { defaultConfig } from '../../src/runtime/config.js';
import { buildRegistry } from '../../src/tools/index.js';

const supportsBackend = process.platform === 'linux' && ['x64', 'arm64'].includes(process.arch);
const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

function fixture() {
  const parent = realpathSync.native(mkdtempSync(join(tmpdir(), 'ff-managed-fd-file-read-')));
  roots.push(parent);
  const root = join(parent, 'project');
  mkdirSync(root);
  mkdirSync(join(root, 'nested'));
  writeFileSync(join(root, 'safe.txt'), 'authoritative sentinel\nsecond line');
  writeFileSync(join(root, 'secret.txt'), 'password=fixture-secret-value');
  writeFileSync(join(root, 'nested', 'safe.txt'), 'nested content');
  writeFileSync(join(root, '.env'), 'denied sentinel');
  writeFileSync(join(root, 'binary'), Buffer.from([0, 255]));
  const stat = lstatSync(root, { bigint: true });
  const grant = Object.freeze({
    canonicalRoot: root,
    workspaceFingerprint: `${stat.dev}:${stat.ino}:${stat.birthtimeNs}`,
  });
  const config = defaultConfig(root);
  config.policy.defaultMode = 'dev';
  const container = new Container(config);
  const registry = buildRegistry(container);
  const principal = withExecutionContext(agentPrincipalFromCredential('fixture'), root, 'managed-session');
  const read = (path: string, workspaceAttachment: NonNullable<ToolCallControl['workspaceAttachment']> = async () => grant,
    args: Record<string, unknown> = {}) =>
    registry.callAgent('file_read', { path, ...args }, { principal, workspaceAttachment });
  const replace = () => {
    renameSync(root, join(parent, 'previous'));
    mkdirSync(root);
    writeFileSync(join(root, 'safe.txt'), 'replacement sentinel must never be delivered');
  };
  return { parent, root, grant, registry, principal, read, replace };
}

describe.skipIf(!supportsBackend)('managed direct-leaf file_read via held root descriptor', () => {
  it('preserves text, offset, secret redaction, binary schema and absolute lexical leaf reads', async () => {
    const h = fixture();
    let checks = 0;
    const guard = async () => { checks++; return h.grant; };
    expect(await h.read('safe.txt', guard)).toMatchObject({ ok: true, data: { content: 'authoritative sentinel\nsecond line' } });
    expect(checks).toBe(2);
    expect(await h.read(join(h.root, 'safe.txt'), guard, { offset: 1, limit: 1 }))
      .toMatchObject({ ok: true, data: { content: 'second line' } });
    expect(await h.read('secret.txt')).toMatchObject({ ok: true, data: { content: 'password= [REDACTED]' } });
    expect(await h.read('binary')).toMatchObject({ ok: true, data: { binary: true, size: 2, path: 'binary' } });
  });

  it('does not follow a managed lexical alias to an otherwise allowed regular file', async () => {
    const h = fixture();
    symlinkSync(join(h.root, 'safe.txt'), join(h.root, 'alias'));
    const result = await h.read(join(h.root, 'alias'));
    expect(result).toMatchObject({ ok: false, error: expect.stringContaining('WORKSPACE_ROOT_UNSAFE_LEAF') });
    expect(JSON.stringify(result)).not.toContain('authoritative sentinel');
    // The explicit unmanaged/local path behavior is not widened or removed.
    expect(await h.registry.call('file_read', { path: 'alias' }))
      .toMatchObject({ ok: true, data: { content: 'authoritative sentinel\nsecond line' } });
  });

  it('retains hard path policy and rejects aliases to denied file names', async () => {
    const h = fixture();
    symlinkSync(join(h.root, '.env'), join(h.root, 'not-env'));
    for (const name of ['.env', 'not-env']) {
      const result = await h.read(name);
      expect(result).toMatchObject({ ok: false, error: expect.stringContaining('denied by policy') });
      expect(JSON.stringify(result)).not.toContain('denied sentinel');
    }
  });

  it('does not read a same-path replacement during the pre-read authority await', async () => {
    const h = fixture();
    const result = await h.read('safe.txt', async () => { h.replace(); return h.grant; });
    expect(result).toMatchObject({ ok: false, error: expect.stringContaining('WORKSPACE_ROOT_ATTACHMENT_CHANGED') });
    expect(JSON.stringify(result)).not.toContain('replacement sentinel');
  });

  it('suppresses read data if the post-read authority guard revokes the grant', async () => {
    const h = fixture();
    let checks = 0;
    const result = await h.read('safe.txt', async () => {
      if (++checks === 2) throw new Error('WORKSPACE_BINDING_STALE');
      return h.grant;
    });
    expect(result).toMatchObject({ ok: false, error: expect.stringContaining('WORKSPACE_BINDING_STALE') });
    expect(JSON.stringify(result)).not.toContain('authoritative sentinel');
  });

  it('rejects a changed workspace fingerprint returned by the post-read guard', async () => {
    const h = fixture();
    let checks = 0;
    const result = await h.read('safe.txt', async () => {
      if (++checks === 2) return { ...h.grant, workspaceFingerprint: '1:2:3' };
      return h.grant;
    });
    expect(result).toMatchObject({ ok: false, error: expect.stringContaining('WORKSPACE_ROOT_ATTACHMENT_CHANGED') });
    expect(JSON.stringify(result)).not.toContain('authoritative sentinel');
  });

  it('rechecks the still-held FD after a post-read await even if the callback returns the same attachment', async () => {
    const h = fixture();
    let checks = 0;
    const result = await h.read('safe.txt', async () => {
      if (++checks === 2) h.replace();
      return h.grant;
    });
    expect(result).toMatchObject({ ok: false, error: expect.stringContaining('WORKSPACE_ROOT_ATTACHMENT_CHANGED') });
    expect(JSON.stringify(result)).not.toContain('authoritative sentinel');
  });

  it('refuses an attachment whose root disagrees with the canonical execution context', async () => {
    const h = fixture();
    const result = await h.read('safe.txt', async () => ({ ...h.grant, canonicalRoot: h.parent }));
    expect(result).toMatchObject({ ok: false, error: expect.stringContaining('WORKSPACE_ROOT_ATTACHMENT_CHANGED') });
    expect(JSON.stringify(result)).not.toContain('authoritative sentinel');
  });

  it('permits repeat reads without quotas and denies an oversized direct leaf without fallback', async () => {
    const h = fixture();
    writeFileSync(join(h.root, 'large'), Buffer.alloc(2_000_001));
    for (let i = 0; i < 66; i++) {
      expect(await h.read('safe.txt')).toMatchObject({ ok: true, data: { content: 'authoritative sentinel\nsecond line' } });
    }
    expect(await h.read('large')).toMatchObject({ ok: false, error: expect.stringContaining('WORKSPACE_ROOT_FILE_TOO_LARGE') });
  });
});

it('keeps nested managed reads on the existing logical path policy; no nested fd-backend claim', async () => {
  const h = fixture();
  expect(await h.read('nested/safe.txt')).toMatchObject({ ok: true, data: { content: 'nested content' } });
});

it.skipIf(supportsBackend)('preserves direct managed logical reads on platforms without this Linux backend', async () => {
  const h = fixture();
  expect(await h.read('safe.txt')).toMatchObject({ ok: true, data: { content: 'authoritative sentinel\nsecond line' } });
});
