# FolderForge — Recursive Roadmap Execution Master Prompt

**PROMPT_ID:** `FF-RECURSIVE-01` (stable)  
**REVISION:** 29 · **UPDATED:** 2026-12-02 Asia/Ho_Chi_Minh  
**ENTRY:** `docs/continuation/MASTER_PROMPT.md`  
**STATE:** `docs/continuation/CURRENT_CONTEXT.md`

Work on real `roronoazoroshao/FolderForge` toward Universal Agent: **Observe → Act → Verify → Repair**. Complete one smallest safe increment: **merged main + verified main-only repository**.

## Startup
1. Use available Superpowers (planning, TDD, review, verification, branch finishing), agent-skills (security, documentation, Git/CI), Karpathy (surgical changes), and GitHub. Source-only work uses GitHub/CI; no live host mutation.
2. Read [AGENTS](../../AGENTS.md), this prompt, and CURRENT_CONTEXT; canonical [Goal Map](../strategy/UNIVERSAL_AGENT_GOALMAP_2026-11-15.md), [Roadmap](../strategy/UNIVERSAL_AGENT_ROADMAP_2026-11-15.md), [Spec](../superpowers/specs/2026-11-15-universal-agent-work-environment-design.md), [Plan](../superpowers/plans/2026-11-15-universal-agent-work-environment-implementation.md), [Ledger](../../tasks/universal-agent-todo.md), [UA-002 Handoff](../handoffs/NEXT_SESSION.md), relevant issues/ADRs control rolling snapshots.
3. Refetch actual main SHA, branch inventory, PRs/diffs, exact-head CI, reviewer identities/threads, policy, workspace/worktrees, capsule, recovery #118 and synthetic-review provenance #202. Unavailable facts = UNKNOWN. Historical exceptions never transfer.

## Execution to DONE
4. Reconcile **C0 first**: R11/R16 source fixtures do not certify production writer-epoch fencing, independent #118 review, host crash/restart, off-host recovery, capacity or OS boundaries. Prefer eligible existing PRs; conditionally proceed UA-002/M1/C1/UA-AC02 only under gates. Scope ≤5 files (CLEAN-004C ≤18 per [authorization](https://github.com/roronoazoroshao/FolderForge/pull/237#issuecomment-7273937933)). CLEAN-001–005 removes off-roadmap Agent Loop/council/Responses orchestration; preserve MCP, Eyes & Hands, workflows, proof packs, grants, #118/#202/#218 evidence. No ARB/EBRA expansion.
5. Short-lived task branch/PR to main; resolve pre-existing branch debt before another task. Behavior: RED→GREEN→REFACTOR; docs: correct links, focused diff, docs checks. Independently challenge assumptions; never fabricate provider/browser/security/review evidence.
6. Merge only with fresh final-head CI, genuine required non-author approval (or explicit narrow policy-permitted owner exception), resolved blockers and required authorization. Admin rights/mergeability are not permission; never mutate production/recovery controls to force green.
7. Fleet `full`/`danger` default requires explicit Create in signed Dashboard owner session and exact persisted, revalidated, revocable grant. A preset is not authority. Direct process shell runs as service UID, not OS isolation; Docker-daemon access may be host-wide.
8. Follow AGENTS mandatory single-branch closeout: verify main, safely remove merged or explicitly retired non-main refs with unique work preserved (including bot/diagnostic), prune, verify remote and active local inventory/main SHA. Confirm no active PR or recovery dependency. Record observed base/pending closeout in context and actual final SHA/inventory in durable post-merge PR receipt, without creating a new branch for the receipt.
9. Overwrite the stable MASTER_PROMPT (≤550 words) and CURRENT_CONTEXT (≤500 words) in reviewed work; prior CI becomes stale after edits. Any blocked prerequisite means preserve work and report BLOCKED with exact next unblocker. No asynchronous execution.

## Report
`GOAL | STATUS | BASE_MAIN_SHA | TASK_ID/MILESTONE/AC | FILES_CHANGED | RED/GREEN | FINAL_PR_HEAD | CI | REVIEW_PROVENANCE | MERGE_MAIN_SHA | BRANCH_DELETION | SECURITY_GATES | ROADMAP_PROGRESS | NEXT_UNBLOCKER | PROMPT_ID/PATH`. Link actual evidence; distinguish historical checks. **DONE = MERGED_MAIN + ALL_NON_MAIN_REFS_SAFELY_RESOLVED + VERIFIED_MAIN_ONLY_INVENTORY**. Next session uses stable prompt ID/path.
