# FolderForge — Rolling Session Context

**CONTEXT_ID:** `FF-RECURSIVE-01/STATE`  
**CHECKED:** 2026-12-01 Asia/Ho_Chi_Minh  
**GOAL:** FE-OWNER-001 verified quickstart tool selection  
**STATUS:** BLOCKED pending final-head CI, visual evidence, independent security review; C0 HOLD  
**MASTER:** [MASTER_PROMPT.md](MASTER_PROMPT.md)

## Verified checkpoint
- Main `ac305e89e744edec57767405c40cd5775a1e5483` (#241); post-merge [CI](https://github.com/roronoazoroshao/FolderForge/actions/runs/46449879533) attempt 2 SUCCESS. CLEAN-001–005 integrated. #118/#202 OPEN, #218 closed unmerged; retain evidence. No host mutation or C0 promotion.
- Owner deleted non-main branches. #242 frontend security candidate `60ea666f46f7d64f0be315703229ded6ed37040d` and #243 approval-state/third-party-audit candidate `09a4bf36690ee7d574eff0a997085ae1f30ac6a4` closed unmerged; exact commits retrievable. Prior CI green, author COMMENTED only; exceptions do not transfer. #230–232 closed deferred; preserve diagnostic workflow evidence, never merge diagnostics.
- #244 closed unmerged; recovered RED `fa93f1fdbb44a3cea3a7bb735c65485a334a0c15`. [CI](https://github.com/roronoazoroshao/FolderForge/actions/runs/46587258204) Ubuntu22 [job](https://github.com/roronoazoroshao/FolderForge/actions/runs/46587258204/job/142436047336) intended failure: selected valid preset expected 201, got 400; 1564 tests passed, 1 failed, 50 skipped. New bounded candidate reuses RED parent.

## Next actions
1. FE-OWNER-001: optional allowlisted toolsPreset (full default); quickstart retains danger, trusted-host, generated credential, verified owner, CSRF, exact path/grant, audit and revocation. UI selector visible; manual setup remains explicit fallback. No anonymous host grant or new root privileges. Verify actual CI, pinned Chromium screenshots and genuine independent security approval before merge. Any affected baselines must use real pinned browser output; scope escalation if needed. MCP unavailable; no live claim. Owner bootstrap still requires existing authenticated OS/SSH session; frictionless local/remote bootstrap and real tools/list/terminal/UI conformance are separate increments.
2. Recover #242 then reconcile #243 on actual main; SEC-VITE-001B root Vite 8.3.8, Rolldown 1.2.18, PostCSS 8.5.32 and native bindings, isolated regeneration/both-tree audit. Keep Playwright pin/comparator. Review newer metadata before changes; no diagnostic merge.
3. UA-002 conditional on C0; no ARB/EBRA expansion.

**Precedence:** [AGENTS.md](../../AGENTS.md), [Goal Map](../strategy/UNIVERSAL_AGENT_GOALMAP_2026-11-15.md), [Roadmap](../strategy/UNIVERSAL_AGENT_ROADMAP_2026-11-15.md), [Task Ledger](../../tasks/universal-agent-todo.md), [UA-002 Handoff](../handoffs/NEXT_SESSION.md).
