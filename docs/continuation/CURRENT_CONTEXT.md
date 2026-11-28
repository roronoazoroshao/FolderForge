# FolderForge — Rolling Session Context

**CONTEXT_ID:** `FF-RECURSIVE-01/STATE`  
**CHECKED:** 2026-11-28 Asia/Ho_Chi_Minh  
**GOAL:** CLEAN-003B/HTTP orphan deletion  
**STATUS:** BLOCKED (fresh CI/review); operational C0 HOLD  
**MASTER:** [MASTER_PROMPT.md](MASTER_PROMPT.md)

## Verified checkpoint
- #226–229 merged, branch absence verified. [#233](https://github.com/roronoazoroshao/FolderForge/pull/233) API retirement merged at main `a93f519d5778d9ad0c0ce43588d321266b82d7fa`; exact HEAD `7cfcfbcd334d256a11ee7922464e80343a90b7ab`, [CI 7/7](https://github.com/roronoazoroshao/FolderForge/actions/runs/46157032632), [consent 1/1](https://github.com/roronoazoroshao/FolderForge/actions/runs/46157032574). [Scoped exception](https://github.com/roronoazoroshao/FolderForge/pull/233#issuecomment-7241202639), direct merge parent, branch ref 404. [Post-merge CI](https://github.com/roronoazoroshao/FolderForge/actions/runs/46158084794) SUCCESS 7/7. Exceptions never transfer.
- CLEAN-003B/HTTP candidate deletes only orphan `src/openai/responses-http.ts` and its subsystem-only `tests/unit/responses-http.test.ts`, plus two continuation docs. Existing HTTP session regression asserts retired routes 404, zero legacy dispatch and MCP tools/list 200; Dashboard retirement regression and auth/history/proof/workflow tests retained. Prior #227 and #233 RED/GREEN established behavior; no new behavioral RED claimed for source deletion.
- Pinned main entrypoints (HTTP/stdio callers, main/control/dashboard/container, multiproject/distributed gateways, remaining Responses store/compat) inspected where accessible. GitHub search incomplete; disposable local git DNS unavailable; full reverse-dependency scan not certified. Fresh candidate typecheck, build, full suite and package/MCP smokes must establish static/test closure before review. No runtime history deletion.
- #118/#202 OPEN, #218 preserved. No live host mutation, no ARB/EBRA expansion or C0/UA promotion.

## Next actions
1. Finish HTTP deletion PR with exact-head CI, genuine review or separate eligible scoped exception, merge/ancestry/ref absence.
2. CLEAN-003B/Store, Compat and Gateway Config Store: delete in dependency order with their subsystem-only tests; retain historical exclusions. CLEAN-004 routes/nav/UI with strict Chromium; CLEAN-005 docs/ledger, preserve history. One implementation branch, ≤5 paths unless authorized.
3. SEC-VITE-001 read-only registry/advisory/integrity/native-binding preflight, then authorized remediation. Reconcile #216 closed unmerged and Dependabot #230–232 separately. UA-002 conditional on C0.

**Precedence:** [AGENTS.md](../../AGENTS.md), [Goal Map](../strategy/UNIVERSAL_AGENT_GOALMAP_2026-11-15.md), [Roadmap](../strategy/UNIVERSAL_AGENT_ROADMAP_2026-11-15.md), [Task Ledger](../../tasks/universal-agent-todo.md), [UA-002 Handoff](../handoffs/NEXT_SESSION.md).
