import type { ToolCallControl } from '../core/types.js';

/** Never infer managed authority from workflow IDs, args or a credential prefix. */
export async function resolveWorkflowAuthority(control?: ToolCallControl): Promise<string | undefined> {
  if (!control?.assertAuthority && !control?.workspaceAttachment && !control?.workflowAuthoritySha256) return undefined;
  if (!control.assertAuthority || !control.workflowAuthoritySha256) throw new Error('Managed workflow authority is unavailable.');
  await control.assertAuthority();
  const digest = await control.workflowAuthoritySha256();
  if (control.signal?.aborted) throw new Error('Managed workflow request cancelled.');
  if (typeof digest !== 'string' || !/^[a-f0-9]{64}$/.test(digest)) throw new Error('Managed workflow authority is unavailable.');
  return digest;
}
