import { describe, expect, it, vi } from 'vitest';
import { createHash } from 'node:crypto';
import { getEventListeners } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { PNG } from 'pngjs';
import { browserTools } from '../../src/tools/browser-tools.js';
import { ArtifactStore } from '../../src/artifacts/artifact-store.js';
import { toCallToolResult } from '../../src/server/mcp-server.js';
import type { ToolContext } from '../../src/core/types.js';

describe('browser composed flow', () => {
  const flow = browserTools().find((tool) => tool.name === 'browser_flow_run')!;

  it('re-enters the agent registry for every governed action and preserves bounded evidence', async () => {
    const callAgent = vi.fn(async (name: string) => ({
      ok: true,
      data: { name },
      ...(name === 'browser_screenshot'
        ? { content: [{ kind: 'image' as const, mimeType: 'image/png', data: Buffer.alloc(64).toString('base64') }] }
        : {}),
    }));
    const record = vi.fn();
    const ctx = {
      projectRoot: '/tmp/project',
      config: {} as ToolContext['config'],
      control: { principal: { id: 'flow-agent', role: 'agent' as const } },
      container: { registry: { callAgent }, audit: { record } },
    } as ToolContext;
    const result = await flow.handler({
      steps: [
        { name: 'open', action: 'browser_open', args: { url: 'http://localhost:3000' } },
        { action: 'wait', ms: 1 },
        { action: 'browser_screenshot', args: { fullPage: true } },
        { action: 'browser_accessibility_audit' },
      ],
    }, ctx);
    expect(result.ok).toBe(true);
    expect(callAgent.mock.calls.map((call) => call[0])).toEqual([
      'browser_open',
      'browser_screenshot',
      'browser_accessibility_audit',
    ]);
    expect(record).toHaveBeenCalledWith(expect.objectContaining({ tool: 'browser_flow_run:wait', ok: true }));
    expect(result.data).toMatchObject({ completedSteps: 4 });
    const evidence = (result.data as { evidence: Array<Record<string, unknown>> }).evidence;
    expect(evidence.find((item) => item.action === 'browser_screenshot')).toMatchObject({
      result: { content: [{ kind: 'image', mimeType: 'image/png', bytes: 64 }] },
    });
  });

  it.each([[false, false], [true, false], [true, true]])('preserves verified large screenshot and comparison artifacts (oversized diagnostics=%s, mismatched dimensions=%s)', async (oversizedDiagnostics, mismatchedDimensions) => {
    const root = mkdtempSync(join(tmpdir(), 'folderforge-browser-flow-artifact-'));
    try {
      const image = new PNG({ width: 256, height: 256 });
      image.data.fill(255);
      const bytes = PNG.sync.write(image, { deflateLevel: 0 });
      expect(bytes.length).toBeGreaterThan(100_000);
      const data = bytes.toString('base64');
      const sha256 = createHash('sha256').update(bytes).digest('hex');
      const artifactId = `art_${sha256}`;
      const byName = new Map(browserTools().map((tool) => [tool.name, tool]));
      const artifacts = new ArtifactStore(root);
      const baseline = artifacts.put(mismatchedDimensions ? PNG.sync.write(new PNG({ width: 1, height: 1 })) : bytes, 'image/png');
      const ctx = {
        projectRoot: root,
        config: {} as ToolContext['config'],
        container: {
          artifacts,
          registry: {
            callAgent: async (name: string, args: Record<string, unknown>) => byName.get(name)!.handler(args, ctx),
          },
          adapters: {
            isEnabled: () => true,
            ensure: async () => ({ callTool: async () => ({
              content: [{ type: 'image', mimeType: 'image/png', data }],
              // The child's reserved comparison field is not parent evidence.
              comparison: { comparable: false, reason: 'Untrusted child claim' },
              ...(oversizedDiagnostics ? { structuredContent: { diagnostic: 'x'.repeat(120_000) } } : {}),
            }) }),
          },
          audit: { record: vi.fn() },
        },
      } as ToolContext;

      const result = await flow.handler({ steps: [
        { action: 'browser_screenshot' },
        { action: 'browser_visual_compare', args: { baselineId: baseline.id, storeDiff: false } },
      ] }, ctx);
      expect(result.ok).toBe(!mismatchedDimensions);
      const evidence = (result.data as { evidence: Array<{ result: { data: unknown; content: unknown } }> }).evidence;
      const metadata = { id: artifactId, sha256, bytes: bytes.length, width: 256, height: 256 };
      const imageEvidence = [{ kind: 'image', mimeType: 'image/png', bytes: bytes.length }];
      expect(evidence[0]!.result).toMatchObject({
        data: { artifact: metadata, ...(oversizedDiagnostics ? { truncated: true } : {}) }, content: imageEvidence,
      });
      expect(evidence[0]!.result.data).not.toHaveProperty('comparison');
      expect(evidence[1]!.result).toMatchObject({
        data: {
          artifact: metadata,
          comparison: mismatchedDimensions
            ? { comparable: false, reason: expect.stringContaining('PNG dimensions differ') }
            : { comparable: true, pixels: 65_536, differentPixels: 0, differencePercent: 0 },
          ...(oversizedDiagnostics ? { truncated: true } : {}),
        }, content: imageEvidence,
      });
      for (const step of evidence) expect(JSON.stringify(step.result.data).length).toBeLessThanOrEqual(100_000);
      const wire = JSON.stringify(toCallToolResult(result));
      expect(wire.includes(data.slice(0, 128))).toBe(false);
      expect(artifacts.read(artifactId).data.equals(bytes)).toBe(true);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('does not retain child-supplied artifact and comparison claims from an unrelated truncated action', async () => {
    const ctx = {
      projectRoot: '/tmp/project',
      config: {} as ToolContext['config'],
      container: {
        registry: { callAgent: async () => ({
          ok: true,
          data: {
            artifact: { id: 'art_' + 'a'.repeat(64), sha256: 'a'.repeat(64) },
            comparison: { comparable: true },
            diagnostic: 'x'.repeat(120_000),
          },
          content: [{ kind: 'image' as const, mimeType: 'image/png', data: 'abc=' }],
        }) },
        audit: { record: vi.fn() },
      },
    } as ToolContext;
    const result = await flow.handler({ steps: [{ action: 'browser_console' }] }, ctx);
    expect(result.ok).toBe(true);
    const evidence = (result.data as { evidence: Array<{ result: { data: unknown } }> }).evidence;
    expect(evidence[0]!.result.data).toMatchObject({ truncated: true });
    expect(evidence[0]!.result.data).not.toHaveProperty('artifact');
    expect(evidence[0]!.result.data).not.toHaveProperty('comparison');
  });

  it('continues collecting diagnostics without reporting a failed step as flow success', async () => {
    const callAgent = vi.fn(async (name: string) => name === 'browser_click'
      ? { ok: false, error: 'Required element not found' }
      : { ok: true, data: { name } });
    const ctx = {
      projectRoot: '/tmp/project',
      config: {} as ToolContext['config'],
      container: { registry: { callAgent }, audit: { record: vi.fn() } },
    } as ToolContext;
    const result = await flow.handler({ steps: [
      { action: 'browser_open', args: { url: 'http://localhost' } },
      { action: 'browser_click', args: { element: 'submit', ref: 'e1' }, continueOnError: true },
      { action: 'browser_console' },
      { action: 'browser_close' },
    ] }, ctx);
    expect(result).toMatchObject({
      ok: false,
      error: expect.stringContaining('Required element not found'),
      data: {
        completedSteps: 4,
        totalSteps: 4,
        evidence: [
          { action: 'browser_open', result: { ok: true } },
          { action: 'browser_click', result: { ok: false, error: 'Required element not found' } },
          { action: 'browser_console', result: { ok: true } },
          { action: 'browser_close', result: { ok: true } },
        ],
      },
    });
    expect(callAgent).toHaveBeenCalledTimes(4);
  });

  it.each([false, true])('does not report success or dispatch another step after an in-flight action is cancelled (more steps=%s)', async (moreSteps) => {
    const controller = new AbortController();
    const callAgent = vi.fn(async () => {
      controller.abort();
      return { ok: true, data: { clicked: true } };
    });
    const ctx = {
      projectRoot: '/tmp/project',
      config: {} as ToolContext['config'],
      control: { signal: controller.signal },
      container: { registry: { callAgent }, audit: { record: vi.fn() } },
    } as ToolContext;

    const result = await flow.handler({ steps: [
      { action: 'browser_click', args: { element: 'submit', ref: 'e1' }, continueOnError: true },
      ...(moreSteps ? [{ action: 'browser_snapshot' }] : []),
    ] }, ctx);

    expect(result).toMatchObject({
      ok: false,
      error: expect.stringContaining('cancelled'),
      data: { evidence: [{ action: 'browser_click', result: { ok: true, data: { clicked: true } } }] },
    });
    expect(callAgent).toHaveBeenCalledTimes(1);
  });

  it('removes the wait step abort listener after the timer completes without removing a caller listener', async () => {
    const controller = new AbortController();
    const callerListener = () => {};
    controller.signal.addEventListener('abort', callerListener);
    const ctx = {
      projectRoot: '/tmp/project',
      config: {} as ToolContext['config'],
      control: { signal: controller.signal },
      container: { audit: { record: vi.fn() } },
    } as ToolContext;

    expect(await flow.handler({ steps: [{ action: 'wait', ms: 1 }, { action: 'wait', ms: 1 }] }, ctx))
      .toMatchObject({ ok: true, data: { completedSteps: 2 } });
    expect(getEventListeners(controller.signal, 'abort')).toEqual([callerListener]);
  });

  it('finishes a cancelled wait promptly, records cancellation and does not dispatch following steps', async () => {
    const controller = new AbortController();
    const callAgent = vi.fn();
    const ctx = {
      projectRoot: '/tmp/project',
      config: {} as ToolContext['config'],
      control: { signal: controller.signal },
      container: { registry: { callAgent }, audit: { record: vi.fn() } },
    } as ToolContext;

    const pending = flow.handler({ steps: [{ action: 'wait', ms: 30_000 }, { action: 'browser_snapshot' }] }, ctx);
    controller.abort();
    expect(await pending).toMatchObject({
      ok: false,
      error: expect.stringContaining('cancelled'),
      data: { evidence: [{ action: 'wait', ok: false }] },
    });
    expect(callAgent).not.toHaveBeenCalled();
    expect(getEventListeners(controller.signal, 'abort')).toEqual([]);
  });

  it('forbids arbitrary browser_eval and stops after the first failed step by default', async () => {
    const callAgent = vi.fn(async (name: string) => name === 'browser_click'
      ? { ok: false, error: 'not found' }
      : { ok: true });
    const ctx = {
      projectRoot: '/tmp/project',
      config: {} as ToolContext['config'],
      container: { registry: { callAgent }, audit: { record: vi.fn() } },
    } as ToolContext;
    expect(await flow.handler({ steps: [{ action: 'browser_eval', args: { function: '() => 1' } }] }, ctx)).toMatchObject({ ok: false, error: expect.stringContaining('not allowed') });
    const failed = await flow.handler({ steps: [
      { action: 'browser_open', args: { url: 'http://localhost' } },
      { action: 'browser_click', args: { element: 'button', ref: 'e1' } },
      { action: 'browser_snapshot' },
    ] }, ctx);
    expect(failed).toMatchObject({ ok: false, data: { completedSteps: 2 } });
    expect(callAgent).toHaveBeenCalledTimes(2);
  });
});
