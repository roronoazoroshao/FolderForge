# FolderForge — Rolling Session Context

**CONTEXT_ID:** `FF-RECURSIVE-01/STATE`  
**CHECKED:** 2026-11-28 Asia/Ho_Chi_Minh  
**GOAL:** CLEAN-003B/Store orphan deletion  
**STATUS:** BLOCKED (fresh CI/review); operational C0 HOLD  
**MASTER:** [MASTER_PROMPT.md](MASTER_PROMPT.md)

## Verified checkpoint
- #226–229 and #233 merged, branch absence verified. [#233 post-merge CI](https://github.com/roronoazoroshao/FolderForge/actions/runs/46158084794) SUCCESS 7/7.
- [#234](https://github.com/roronoazoroshao/FolderForge/pull/234) HTTP orphan removal merged at main `a193192f4c8121ac3617df240dccb0fd7147befd`; exact HEAD `ed72a47f260b7f2f295957da03a573ffd27b30a0`, [CI](https://github.com/roronoazoroshao/FolderForge/actions/runs/46158913844) SUCCESS 7/7, Ubuntu 1573 passed/48 skipped, macOS 1570 passed/51 skipped, Chromium 26/26. [Scoped exception](https://github.com/roronoazoroshao/FolderForge/pull/234#issuecomment-7241426894), direct parent, main confirmed, ref 404. [Post-merge CI](https://github.com/roronoazoroshao/FolderForge/actions/runs/46159630006) queued at inspection. Exceptions never transfer.
- CLEAN-003B/Store candidate deletes `src/openai/responses-store.ts` and its three subsystem-only tests in `tests/unit/responses-store.test.ts`, plus two continuation docs. HTTP handler already absent on main; pinned main/control/dashboard/container/HTTP/compat/config entrypoints inspected, no Store consumers found there. Code search previously incomplete; exhaustive scan not certified. Fresh typecheck/build/full suite/package/MCP smoke required. No new behavioral RED claimed for detached code removal. Independent HTTP and Dashboard retirement regressions retained; no historical data deletion.
- #118/#202 OPEN, #218 preserved. No live host mutation, no ARB/EBRA expansion or C0/UA promotion.

## Next actions
1. Finish Store deletion PR with final exact-head CI, genuine review or separate eligible scoped exception, merge/ancestry/ref absence.
2. CLEAN-003B/Compat, Gateway Config Store: delete subsystem code/tests in bounded increments, retain historical exclusions. CLEAN-004 routes/nav/UI with strict Chromium; CLEAN-005 docs/ledger, preserve evidence. One implementation branch, ≤5 paths unless authorized.
3. SEC-VITE-001 read-only registry/advisory/integrity/native-binding preflight, then authorized remediation. Reconcile #216 closed unmerged and Dependabot #230–232 separately. UA-002 conditional on C0.

**Precedence:** [AGENTS.md](../../AGENTS.md), [Goal Map](../strategy/UNIVERSAL_AGENT_GOALMAP_2026-11-15.md), [Roadmap](../strategy/UNIVERSAL_AGENT_ROADMAP_2026-11-15.md), [Task Ledger](../../tasks/universal-agent-todo.md), [UA-002 Handoff](../handoffs/NEXT_SESSION.md).
