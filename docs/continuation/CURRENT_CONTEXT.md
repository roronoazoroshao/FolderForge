# FolderForge — Rolling Session Context

**CONTEXT_ID:** `FF-RECURSIVE-01/STATE`  
**CHECKED:** 2026-11-28 Asia/Ho_Chi_Minh  
**GOAL:** CLEAN-003A/API  
**STATUS:** BLOCKED (fresh CI/review); operational C0 HOLD  
**MASTER:** [MASTER_PROMPT.md](MASTER_PROMPT.md)

## Verified checkpoint
- #226–228 merged. [#229](https://github.com/roronoazoroshao/FolderForge/pull/229) UI retirement merged at `a7c0096f0c555fb2b010f1bd59208c1a957b8d64`; exact HEAD `f807a71aebc44eca5bf3b045f1d99ca0283e2635` [CI 7/7](https://github.com/roronoazoroshao/FolderForge/actions/runs/46133155842), Chromium 26/26, [consent 1/1](https://github.com/roronoazoroshao/FolderForge/actions/runs/46133155768). [Owner exception](https://github.com/roronoazoroshao/FolderForge/pull/229#issuecomment-7240995906); direct parent, main confirmed, ref 404. [Post-merge CI](https://github.com/roronoazoroshao/FolderForge/actions/runs/46156847166) pending. Exceptions never transfer.
- API RED `d6773759ffeb11008b311bbdffd8029c7e34ceb3` [failure log](https://github.com/roronoazoroshao/FolderForge/actions/runs/45909375682/job/140213757957): 1 intended failure, 1578 passed/47 skipped. Main Dashboard blob matches RED exactly. Reuse test blob `d0e2937f8e44202619ea52d4d96072a03cd963cc` and candidate Dashboard blob `ee214be0468ff284c2f5ea8d19bc16c1bae323a3` from `e1f3f44ceb6aa0dae9c3a17c05d32c222af791b0`. No new RED execution or fresh GREEN claimed.
- Four paths: remove two Dashboard endpoints and unused option; preserve auth, Mission Control, MCP tunnel and historical bytes regression; two continuation docs. Main/control entrypoints inspected, code search inconclusive; full runtime closure pending. No host inspection/mutation per owner. #118/#202 OPEN, #218 preserved, no C0/UA promotion or ARB/EBRA expansion.

## Next actions
1. Finish API PR with fresh exact-head CI, genuine review or separate eligible scoped exception; merge/ancestry/ref absence.
2. CLEAN-003B orphan HTTP/store/compat/config and subsystem-only tests; retain historical exclusions. CLEAN-004 routes/nav/UI with strict Chromium; CLEAN-005 docs/ledger, preserve history. One implementation branch, ≤5 paths unless authorized.
3. SEC-VITE-001 registry/advisory/integrity/native-binding preflight, then authorized remediation. Reconcile #216 closed unmerged and Dependabot #230–232 separately. UA-002 conditional on C0.

**Precedence:** [AGENTS.md](../../AGENTS.md), [Goal Map](../strategy/UNIVERSAL_AGENT_GOALMAP_2026-11-15.md), [Roadmap](../strategy/UNIVERSAL_AGENT_ROADMAP_2026-11-15.md), [Task Ledger](../../tasks/universal-agent-todo.md), [UA-002 Handoff](../handoffs/NEXT_SESSION.md).
