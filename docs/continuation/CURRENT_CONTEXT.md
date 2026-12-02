# FolderForge — Rolling Session Context

**CONTEXT_ID:** `FF-RECURSIVE-01/STATE`  
**CHECKED:** 2026-12-02 Asia/Ho_Chi_Minh  
**GOAL:** SEC-CROSS-SPAWN-001A/B; clear CI blocker for repository-wide main-only closeout  
**STATUS:** BLOCKED pending final-head CI and genuine independent security approval; operational C0 HOLD
**MASTER:** [MASTER_PROMPT.md](MASTER_PROMPT.md)

## Observed checkpoint

- Actual `main` is `8cfbf2ae65be3f5ededdbb6162c6ce8a1664a34e`: [#249](https://github.com/roronoazoroshao/FolderForge/pull/249) owner-merged Full/Danger plus explicit signed Dashboard owner quickstart at 04:08:12Z. Final CI failed; no GitHub reviews. Direct process uses service UID, not OS isolation; Windows owner broker fails closed. No security-gate waiver or UA/C0 advancement.
- CLEAN-001–005 integrated. #118/#202 OPEN; #218 closed unmerged, preserve recovery/evidence. C0 HOLD: writer fencing, independent review, production restart/crash, off-host recovery and capacity. No live host/IPC mutation, ARB/EBRA expansion or exception transfer.
- [#247](https://github.com/roronoazoroshao/FolderForge/pull/247) previous head `d45a37d0a467f26e82cb9d3132b3f31c00495f83`: RED `ba748a9cf58444d76f1896e4d2b479186b7e1610` 5 failed/9 passed, GREEN 14/14; exact-head [historical CI](https://github.com/roronoazoroshao/FolderForge/actions/runs/46602971424) 7/7. Fixture pins cross-spawn 7.1.0, glob 14.0.7, minimatch 11.0.5; isolated lock-only audit 0, Playwright pin retained. Root cross-spawn 7.1.0 override/lock separately verified, then included in owner-authorized seven-path PR. Frontend advisories remain separate.
- Reconciled #247 against main at head `98c6fb1b0c4b213ce9dce173d507c83945350a91`; [CI](https://github.com/roronoazoroshao/FolderForge/actions/runs/46813930840) reproduced new fixture minimatch advisories. Owner approved expanding the same PR: root and fixture minimatch 11.0.10, tar 8.0.5, release preflight and provenance API migration. Baseline lock-only audit root 2 high/fixture 1 high; isolated candidate root and fixture 0. RED 8/20 failed, then 3 release provenance tests exposed tar 8 entry API; fixed with awaited entry.bytes(). Targeted GREEN 55/55, additional malicious archive tests 4/4; Node 24 Linux real third-party MCP probes 5/5, typecheck/lint/docs/architecture passed. Fresh final-head CI and genuine independent GitHub security approval still required; in-session reviewer is not external approval. No audit suppression.

## Main-only cleanup

- Owner-approved remote retirement: [#245](https://github.com/roronoazoroshao/FolderForge/pull/245) `d7128fdf44307329661570c93218cd30ef7fa048`, [#246](https://github.com/roronoazoroshao/FolderForge/pull/246) `29797afb5994d85b3922d6c5df1ac50600728ee9`, [#248](https://github.com/roronoazoroshao/FolderForge/pull/248) `d3114ca8632ad134d3408349dd4ecd6371a7cca8`, diagnostic [#251](https://github.com/roronoazoroshao/FolderForge/pull/251) `869395ead6ccc0606f114ef5d0e7ce8c3d350f6a`. Closed unmerged; branch refs deleted; exact PR head refs verified after deletion. Diagnostic workflow never merge.
- Remote inventory now exactly three branches: `main`, `fix/sec-cross-spawn-fixture` (#247), `docs/main-only-branch-policy` ([#250](https://github.com/roronoazoroshao/FolderForge/pull/250)). Local validation used a disposable clone; production worktrees untouched. GitHub auto-deletes merged head branches.
- #250 prior head `dfcf4a7a5829300fa5f7ce92fa15af12fe7f74dd`; [CI](https://github.com/roronoazoroshao/FolderForge/actions/runs/46811403218) 4/7 (Node22 fixture audit failures on three OS), docs and Chromium passed. No non-author GitHub approval. Policy remains unmerged.

## Next actions

1. Refetch exact #247 head, final CI, review and merge status. Only merge with required approval/checks; verify main SHA and remote branch deletion.
2. Reconcile #250 against actual updated main, refresh exact-head CI/review; merge and verify main-only branch inventory. Do not start new branches.
3. Preserve #118/#202/#218 gates; no milestone advance or production mutation. No automatic reuse of archived PR work without a new bounded reviewed task.

**Precedence:** [AGENTS.md](../../AGENTS.md), [Goal Map](../strategy/UNIVERSAL_AGENT_GOALMAP_2026-11-15.md), [Roadmap](../strategy/UNIVERSAL_AGENT_ROADMAP_2026-11-15.md), [Task Ledger](../../tasks/universal-agent-todo.md), [UA-002 Handoff](../handoffs/NEXT_SESSION.md).
