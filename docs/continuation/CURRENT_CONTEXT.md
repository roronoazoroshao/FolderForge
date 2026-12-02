# FolderForge — Rolling Session Context

**CONTEXT_ID:** `FF-RECURSIVE-01/STATE`  
**CHECKED:** 2026-12-02 Asia/Ho_Chi_Minh  
**GOAL:** Adopt main-only branch completion invariant; safely resolve all non-main refs  
**STATUS:** BLOCKED (policy PR and existing branch debt; operational C0 HOLD)  
**MASTER:** [MASTER_PROMPT.md](MASTER_PROMPT.md)

## Observed checkpoint
- [#249](https://github.com/roronoazoroshao/FolderForge/pull/249) merged by owner at 04:08:12Z; observed main `8cfbf2ae65be3f5ededdbb6162c6ce8a1664a34e`. Source defaults Full/Danger plus explicit signed Dashboard owner quickstart. Direct process is service UID, not OS isolation; Windows owner broker fails closed. [Final CI](https://github.com/roronoazoroshao/FolderForge/actions/runs/46805716292) failed; no GitHub review submissions. Merge does not clear C0, UA-002/UA-015 or release/security gates; no exception transfers.
- #118/#202 OPEN; #218 closed unmerged, preserve historical evidence and recovery worktrees. C0 HOLD: writer fencing, genuine independent review, production crash/restart, off-host recovery/capacity. No live host mutation; no milestone promotion.
- CLEAN-001–005 integrated (#226–229, #233–240). [#240](https://github.com/roronoazoroshao/FolderForge/pull/240) scoped owner exception does not transfer.

## Branch inventory (remote verified)
1. `main`
2. `docs/main-only-branch-policy` — [#250](https://github.com/roronoazoroshao/FolderForge/pull/250)
3. `fix/fe-owner-quickstart-tool-preset` — [#245](https://github.com/roronoazoroshao/FolderForge/pull/245), draft, audit and strict Chromium failure
4. `fix/owner-ipc-crash-recovery` — [#246](https://github.com/roronoazoroshao/FolderForge/pull/246), draft, audit failure
5. `fix/sec-cross-spawn-fixture` — [#247](https://github.com/roronoazoroshao/FolderForge/pull/247), draft, [historical CI green](https://github.com/roronoazoroshao/FolderForge/actions/runs/46602971424), diverged from main; genuine independent security approval absent
6. `diagnostic/fe-owner-001-evidence` — unique evidence workflow
7. `dependabot/github_actions/actions/attest-badbb428b0055a04f53d6ce00bda98cf1c04e56e` — unique publish workflow update

GitHub auto-delete merged head branches is enabled. All six non-main refs have unique commits; do not discard active PRs. No remote deletion performed. Active local workspace unavailable; checkout proof UNKNOWN.

## Policy and next unblocker
- [Design](../superpowers/specs/2026-12-02-main-only-branch-policy-design.md) / [plan](../superpowers/plans/2026-12-02-main-only-branch-policy.md): DONE requires all required gates, merged main, safe retirement/cleanup and verified main-only inventory. Record post-merge evidence in PR receipt, not a new branch.
- Prior #250 head `f6532e950e214e907f3d499193f73e4e3b107f89`: [CI](https://github.com/roronoazoroshao/FolderForge/actions/runs/46810238815) failed on three Node22 jobs at fixture audit (1 critical, 1 high, 1 moderate; protocol probes 5/5). Documentation checks 6/6, Chromium passed. No genuine non-author GitHub approval. Refetch new HEAD and CI after this revision.
- First resolve #247's conflicts and obtain fresh CI/security review; do not suppress audit. Then #250 and other refs through normal gates or documented owner-approved retirement with restorable work. Verify all branch heads and local worktree safety before deletion. Preserve #118/#202/#218; report BLOCKED until actual closeout.

**Precedence:** [AGENTS.md](../../AGENTS.md), [Goal Map](../strategy/UNIVERSAL_AGENT_GOALMAP_2026-11-15.md), [Roadmap](../strategy/UNIVERSAL_AGENT_ROADMAP_2026-11-15.md), [Ledger](../../tasks/universal-agent-todo.md), [Handoff](../handoffs/NEXT_SESSION.md).
