# FolderForge — Rolling Session Context

**CONTEXT_ID:** `FF-RECURSIVE-01/STATE`  
**CHECKED:** 2026-11-30 Asia/Ho_Chi_Minh  
**GOAL:** CLEAN-003B/Config orphan deletion  
**STATUS:** BLOCKED (fresh CI/review); operational C0 HOLD  
**MASTER:** [MASTER_PROMPT.md](MASTER_PROMPT.md)

## Verified checkpoint
- #226–229 and #233–235 merged, branch absence verified. [#235 post-merge CI](https://github.com/roronoazoroshao/FolderForge/actions/runs/46347706187) SUCCESS.
- [#236](https://github.com/roronoazoroshao/FolderForge/pull/236) Compat orphan removal merged at `278ed7f1f6469dae16dd35441107374d1f3948c1`; exact HEAD `04146ad5d6fe99458c0be0f1a747efadfa64db2d`, [CI](https://github.com/roronoazoroshao/FolderForge/actions/runs/46347839134) SUCCESS 7/7, Ubuntu 1567 passed/48 skipped, macOS Node24 1564 passed/51 skipped, Chromium 26/26. [Scoped exception](https://github.com/roronoazoroshao/FolderForge/pull/236#issuecomment-7272123294), direct parent, main confirmed, ref 404. [Post-merge CI](https://github.com/roronoazoroshao/FolderForge/actions/runs/46376436921) in progress at inspection. Exceptions never transfer.
- CLEAN-003B/Config candidate deletes `src/control/responses-gateway-store.ts` and three subsystem-only tests in `tests/unit/responses-gateway-store.test.ts`, plus two continuation docs. HTTP/Store/Compat absent on main. Pinned main/control CLI/service/dashboard/container/config/OpenAI tunnel store inspected, no consumers observed there. Independent Dashboard regression still asserts byte-identical historical responses-gateway.json and authenticated tunnel status; no migration or data deletion. Existing denied globs unchanged. Exhaustive reverse-dependency scan not certified; require fresh typecheck/build/full suite/package/MCP smoke. No new behavioral RED claimed.
- #118/#202 OPEN, #218 preserved. No live host mutation, no ARB/EBRA expansion or C0/UA promotion.

## Next actions
1. Finish Config PR with final exact-head CI, genuine review or separate eligible scoped exception, merge/ancestry/ref absence.
2. CLEAN-004 routes/nav/UI with strict Chromium; CLEAN-005 docs/ledger, preserve evidence. One implementation branch, ≤5 paths unless authorized.
3. SEC-VITE-001 read-only preflight partial: frontend Vite 6.4.4, root Vite 8.3.5/Rolldown 1.2.16/PostCSS override 8.5.23. Upstream tags Vite 6.4.6/8.3.7/8.3.8, Rolldown 1.2.18, PostCSS 8.5.32 verified; Vite 8.3.7/8.3.8 require ^8.5.32 and ~1.2.18. Verify registry integrity and all native bindings; reconcile advisories, #216 and Dependabot #230–232. UA-002 conditional on C0.

**Precedence:** [AGENTS.md](../../AGENTS.md), [Goal Map](../strategy/UNIVERSAL_AGENT_GOALMAP_2026-11-15.md), [Roadmap](../strategy/UNIVERSAL_AGENT_ROADMAP_2026-11-15.md), [Task Ledger](../../tasks/universal-agent-todo.md), [UA-002 Handoff](../handoffs/NEXT_SESSION.md).
