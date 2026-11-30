# FolderForge — Rolling Session Context

**CONTEXT_ID:** `FF-RECURSIVE-01/STATE`  
**CHECKED:** 2026-11-30 Asia/Ho_Chi_Minh  
**GOAL:** CLEAN-003B/Compat orphan deletion  
**STATUS:** BLOCKED (fresh CI/review); operational C0 HOLD  
**MASTER:** [MASTER_PROMPT.md](MASTER_PROMPT.md)

## Verified checkpoint
- #226–229 and #233–234 merged, branch absence verified. [#234 post-merge CI](https://github.com/roronoazoroshao/FolderForge/actions/runs/46159630006) SUCCESS.
- [#235](https://github.com/roronoazoroshao/FolderForge/pull/235) Store orphan removal merged at `30847e5b76c6609727a5f8e8fbcc342487ebc40b`; exact HEAD `87a463dfe6662fb481cdff4d718792c5b6f4f15f`, [CI](https://github.com/roronoazoroshao/FolderForge/actions/runs/46159715368) SUCCESS 7/7, Ubuntu 1570 passed/48 skipped, macOS Node24 1567 passed/51 skipped, Chromium 26/26. [Scoped exception](https://github.com/roronoazoroshao/FolderForge/pull/235#issuecomment-7267978979), direct parent, main confirmed, ref 404. [Post-merge CI](https://github.com/roronoazoroshao/FolderForge/actions/runs/46347706187) in progress at inspection. Exceptions never transfer.
- CLEAN-003B/Compat candidate deletes `src/openai/responses-compat.ts` and its three subsystem-only tests in `tests/unit/responses-compat.test.ts`, plus two continuation docs. HTTP and Store already absent on main; pinned main/control/dashboard/container/HTTP/tools/multiproject/config entrypoints inspected for Compat import and exported names, no consumers observed there. Exhaustive reverse-dependency scan not certified; require fresh typecheck/build/full suite/package/MCP smoke. No new behavioral RED claimed. Independent HTTP, Dashboard retirement and ownership/proof regressions retained. No historical data deletion.
- #118/#202 OPEN, #218 preserved. No live host mutation, no ARB/EBRA expansion or C0/UA promotion.

## Next actions
1. Finish Compat PR with final exact-head CI, genuine review or separate eligible scoped exception, merge/ancestry/ref absence.
2. CLEAN-003B/Config: remove detached Gateway Config Store and subsystem-only tests, preserve historical exclusions. CLEAN-004 routes/nav/UI with strict Chromium; CLEAN-005 docs/ledger, preserve evidence. One implementation branch, ≤5 paths unless authorized.
3. SEC-VITE-001 read-only preflight partial: frontend Vite 6.4.4, root Vite 8.3.5/Rolldown 1.2.16/PostCSS override 8.5.23 below Vite constraint ^8.5.30; verify registry integrity, native bindings and advisories before remediation. Reconcile #216 and Dependabot #230–232. UA-002 conditional on C0.

**Precedence:** [AGENTS.md](../../AGENTS.md), [Goal Map](../strategy/UNIVERSAL_AGENT_GOALMAP_2026-11-15.md), [Roadmap](../strategy/UNIVERSAL_AGENT_ROADMAP_2026-11-15.md), [Task Ledger](../../tasks/universal-agent-todo.md), [UA-002 Handoff](../handoffs/NEXT_SESSION.md).
