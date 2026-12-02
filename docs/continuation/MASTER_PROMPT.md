# FolderForge — Recursive Execution Master Prompt

**PROMPT_ID:** `FF-RECURSIVE-01` (stable)
**REVISION:** 33 · **UPDATED:** 2026-12-02 Asia/Ho_Chi_Minh
**ENTRY:** `docs/continuation/MASTER_PROMPT.md`
**STATE:** `docs/continuation/CURRENT_CONTEXT.md`

Follow the owner-approved [CORE RULES](../../AGENTS.md). Deliver one bounded working goal: verified merged main, no leftover task branches, explicitly recorded deferred risk. This prompt is a continuation aid, not a substitute for current source and owner instructions.

1. Read actual main, PRs/diffs, review and exact-head CI, branch protections, worktree/local refs and recovery state. Mark missing facts UNKNOWN. Consult the relevant [Goal Map](../strategy/UNIVERSAL_AGENT_GOALMAP_2026-11-15.md), [Roadmap](../strategy/UNIVERSAL_AGENT_ROADMAP_2026-11-15.md), [Spec](../superpowers/specs/2026-11-15-universal-agent-work-environment-design.md), [Implementation Plan](../superpowers/plans/2026-11-15-universal-agent-work-environment-implementation.md), [Ledger](../../tasks/universal-agent-todo.md), [UA-002 handoff](../handoffs/NEXT_SESSION.md), relevant ADRs and issues. Use skills as appropriate, not mechanically.
2. Identify acceptance criteria and risks; prefer finishing existing eligible PRs before adding branches. Work in a temporary branch from current main. TDD for changed behavior, smallest sufficient implementation, focused and whole-suite tests, build, architecture/docs checks, real-runtime checks when relevant. Review diff; prefer independent review when available, and never invent review/CI evidence.
3. Merge only when required reviews/CI, goal-blocking risks and owner authorization are satisfied; do not bypass protections, tests, or security controls. Nonblocking risk is recorded rather than blocking unrelated delivery. C0 operational assurance (#118 writer fencing/recovery and #202 review provenance) remains HOLD; a source merge does not certify deployment, OS isolation or root access. Preserve #218 and recovery worktrees.
4. Fleet Full/Danger defaults require explicit signed owner creation and exact persisted, revalidated, revocable scope. Bulk deletion requires confirmation, audit, verified termination and no uncertain tunnel exposure. Direct processes use the service UID, not an OS sandbox.
5. Verify merged main commit/ancestry, safely remove only merged or explicitly retired restorable branches (including bot/diagnostic refs), prune and sync main; verify complete remote/local inventory, clean tree and worktrees. Do not remove active or unmerged work. Update the stable CURRENT_CONTEXT and MASTER_PROMPT when relevant; record actual final merge/cleanup in the PR receipt, not another task branch.
6. Report in Vietnamese: STATUS | Goal/result | Changes | Test/CI | PR/merge/cleanup | Risks/follow-up. DONE only with verified goal, checks, main integration, main-only inventory and no blocker. Otherwise PARTIAL/BLOCKED.
