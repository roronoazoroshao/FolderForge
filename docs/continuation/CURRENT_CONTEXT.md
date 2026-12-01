# FolderForge — Rolling Session Context

**CONTEXT_ID:** `FF-RECURSIVE-01/STATE`  
**CHECKED:** 2026-12-01 Asia/Ho_Chi_Minh  
**GOAL:** SEC-CROSS-SPAWN-001A/B fixture and root remediation  
**STATUS:** BLOCKED pending exact-head CI and independent security review; C0 HOLD  
**MASTER:** [MASTER_PROMPT.md](MASTER_PROMPT.md)

## Verified checkpoint
- Main `ac305e89e744edec57767405c40cd5775a1e5483` (#241); CLEAN-001–005 integrated. #118/#202 OPEN, #218 closed unmerged; preserve evidence. No transferred exceptions or production mutations.
- [#245](https://github.com/roronoazoroshao/FolderForge/pull/245) `28544822225b399a38cee461990d45597cd05e62`: selected preset independent of verified danger/trusted-host grant; 15/15 integration; [CI](https://github.com/roronoazoroshao/FolderForge/actions/runs/46591665096) blocked by fixture audit and Fleet PNG differences. [Diagnostic evidence](https://github.com/roronoazoroshao/FolderForge/actions/runs/46593792600), artifact 15461265211. Never merge diagnostic workflows.
- [#246](https://github.com/roronoazoroshao/FolderForge/pull/246) `29797afb5994d85b3922d6c5df1ac50600728ee9`: stale Linux owner IPC recovery, local 29/29, lint/typecheck; [CI](https://github.com/roronoazoroshao/FolderForge/actions/runs/46598721412) visual PASS, Node24 three OS PASS; Node22 failure/in-progress. No independent approval. Live owner IPC unavailable; production listeners 17332/7411/7412 preserved.
- SEC-CROSS-SPAWN-001A RED `ba748a9cf58444d76f1896e4d2b479186b7e1610`: isolated fixture expectations 5 fail/9 pass before fix. GREEN 14/14, isolated lock regeneration and npm ci (140 packages), lock-only audit 0. Registry SRI verified for cross-spawn 7.1.0 (GHSA-ghv9-86vm-4v8m), glob 14.0.7 (GHSA-qxr8-q827-836c), minimatch 11.0.5. Fixture lock SHA256 `812d0f69d8b5ec4aa955bbb3abab8d7c04fe3d9138ba7420e266d06b1121e5ab`. Preserve exact Playwright pin. No runtime compatibility claim beyond verified tests.

## Next actions
1. Final CI and genuine independent security review for combined fixture/root candidate; then integrate and verify ancestry/branch absence. Root 7.1.0 remediation added on #247 (7 paths total, owner requested completion of existing branch after scope disclosure). CI npm 10.9.9 regenerated lock; preserved exact 10 unchanged libc records, sole changed package record cross-spawn. Isolated npm ci 286 packages, production/full audit 0. Lock SHA256 `6b2f2e50f5766ee50593866f77e25861472c737d0f5cfa017f3a0c6969f952a6`. Recheck exact-head CI and review; prior 46600012763 was 6/7, only root production audit failed. Frontend React Router/Vite audit remains; recover #242/#243 closed unmerged exact commits, reconcile applicable patches. SEC-VITE-001B requires isolated registry/integrity/native binding validation and Node compatibility.
2. Reconcile #246 and #245 on actual main, actual pinned Chromium baseline review; preserve selected preset for existing Fleet, improve owner guidance, verify real owner pairing and runtime tools. No ambient trust or root elevation. Keep MCP/tunnels untouched pending safe deployment; do not manipulate production sockets.
3. UA-002 conditional on C0; no ARB/EBRA expansion.

**Precedence:** [AGENTS.md](../../AGENTS.md), [Goal Map](../strategy/UNIVERSAL_AGENT_GOALMAP_2026-11-15.md), [Roadmap](../strategy/UNIVERSAL_AGENT_ROADMAP_2026-11-15.md), [Task Ledger](../../tasks/universal-agent-todo.md), [UA-002 Handoff](../handoffs/NEXT_SESSION.md).
