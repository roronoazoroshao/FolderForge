# FolderForge — Rolling Session Context

**CONTEXT_ID:** `FF-RECURSIVE-01/STATE`  
**CHECKED:** 2026-11-30 Asia/Ho_Chi_Minh  
**GOAL:** CLEAN-004A Agent Loops route retirement  
**STATUS:** BLOCKED (GREEN CI/review pending); operational C0 HOLD  
**MASTER:** [MASTER_PROMPT.md](MASTER_PROMPT.md)

## Verified checkpoint
- #226–229 and #233–236 merged, integrated refs absent. #236 post-merge CI 46376436921 SUCCESS.
- [#237](https://github.com/roronoazoroshao/FolderForge/pull/237) merged at `c18ec1465745ca4e098c262c2df1f65f2b6a774c`; exact HEAD `0de608a6a1c62b69a1651b1de4046c1d846ccfc7`, [CI](https://github.com/roronoazoroshao/FolderForge/actions/runs/46376598545) SUCCESS 7/7. Ubuntu 1564 passed/48 skipped, macOS Node24 1561 passed/51 skipped, Chromium 26/26. Direct parent, main confirmed, ref 404. [Post-merge CI](https://github.com/roronoazoroshao/FolderForge/actions/runs/46388714900) SUCCESS. Four CLEAN-003B module/test pairs absent; historical config regression retained.
- [Owner authorization](https://github.com/roronoazoroshao/FolderForge/pull/237#issuecomment-7273937933): #237 exception only; CLEAN-004A/B ≤5 files each, CLEAN-004C ≤18 files limited to navigation, legacy screens, regression tests, affected visual baselines and continuation docs. CI/review gates unchanged.
- [#238 RED](https://github.com/roronoazoroshao/FolderForge/actions/runs/46389067543/job/141746666972) exact HEAD `9a0bc3a7494596099efb2944c3edd143c64dc1b0`: Chromium 26 pass/1 intended fail (`GET /agent-loops` expected none); six other CI jobs and consent regression pass. GREEN candidate replaces legacy route with Navigate to Fleet (replace history), removes orphan AgentLoops screen after scanning all other SPA files. Shared nav and 12 strict baselines unchanged until CLEAN-004C. Five-path final diff; existing Responses and MCP regressions retained. Fresh CI and review required.
- #118/#202 OPEN, #218 preserved. No live host mutation, ARB/EBRA expansion or C0/UA promotion.

## Next actions
1. Verify GREEN on final #238 HEAD with pinned Chromium 27/27, all CI and consent jobs; genuine independent review or separate scoped exception, merge and ref absence.
2. CLEAN-004B retire Responses route/screen and adapt regression; preserve historical visual evidence; use authorized CLEAN-004C atomic baseline/nav change if necessary. Never weaken comparator. CLEAN-005 docs/ledger.
3. SEC-VITE-001 registry integrity/native bindings pending. Frontend Vite 6.4.4; root Vite 8.3.5/Rolldown 1.2.16/PostCSS override 8.5.23. Upstream tags Vite 6.4.6/8.3.7/8.3.8, Rolldown 1.2.18, PostCSS 8.5.32 verified. Reconcile advisories, #216 and #230–232. UA-002 conditional on C0.

**Precedence:** [AGENTS.md](../../AGENTS.md), [Goal Map](../strategy/UNIVERSAL_AGENT_GOALMAP_2026-11-15.md), [Roadmap](../strategy/UNIVERSAL_AGENT_ROADMAP_2026-11-15.md), [Task Ledger](../../tasks/universal-agent-todo.md), [UA-002 Handoff](../handoffs/NEXT_SESSION.md).
