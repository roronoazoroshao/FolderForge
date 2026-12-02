# FolderForge — Rolling Session Context

**CONTEXT_ID:** `FF-RECURSIVE-01/STATE`  
**CHECKED:** 2026-12-02 Asia/Ho_Chi_Minh  
**GOAL:** Adopt repository-wide main-only branch completion invariant  
**STATUS:** BLOCKED (policy PR pending; existing non-main branches require safe resolution)  
**MASTER:** [MASTER_PROMPT.md](MASTER_PROMPT.md)

## Main-only policy change

- Design: [main-only branch policy](../superpowers/specs/2026-12-02-main-only-branch-policy-design.md).
- Plan: [implementation plan](../superpowers/plans/2026-12-02-main-only-branch-policy.md).
- `AGENTS.md` and `MASTER_PROMPT.md` now require every task/goal marked `DONE` to end with exactly one branch, `main`, verified through GitHub API, `git ls-remote --heads origin`, local branch refs and `git fetch --prune`.
- Short-lived task branches remain allowed during active work. No branch may be force-deleted or discarded while it contains unique unmerged work or recovery evidence. Any unresolved branch blocks `DONE`.
- Policy PR branch: `docs/main-only-branch-policy`; this branch must itself be merged through normal gates and deleted after merge.

## Live repository state (verified 2026-12-02)

- `main` SHA: `8cfbf2ae65be3f5ededdbb6162c6ce8a1664a34e`.
- GitHub currently lists **7 branches**, so the new single-branch invariant is **not yet satisfied**:
  1. `main`
  2. `docs/main-only-branch-policy` (this policy change)
  3. `fix/fe-owner-quickstart-tool-preset` — [PR #245](https://github.com/roronoazoroshao/FolderForge/pull/245), open
  4. `fix/owner-ipc-crash-recovery` — [PR #246](https://github.com/roronoazoroshao/FolderForge/pull/246), open
  5. `fix/sec-cross-spawn-fixture` — [PR #247](https://github.com/roronoazoroshao/FolderForge/pull/247), open
  6. `diagnostic/fe-owner-001-evidence` — diagnostic evidence branch; inspect dependencies/evidence before disposition
  7. `dependabot/github_actions/actions/attest-badbb428b0055a04f53d6ce00bda98cf1c04e56e` — bot update branch; inspect associated PR before disposition
- [PR #249](https://github.com/roronoazoroshao/FolderForge) was merged at 2026-12-02T04:08:12Z; merge commit / current `main` SHA is `8cfbf2ae65be3f5ededdbb6162c6ce8a1664a34e`.
- Do not delete #245/#246/#247 or diagnostic/bot refs blindly. Inspect their diffs, reviews, checks and unique commits; merge or obtain documented owner-approved abandonment and preserve unique work before deleting.
- After this policy PR merges and its branch is deleted, five non-main branches will still remain. Resolve them before any goal can be reported `DONE` under the new policy.

## Next actions

1. Review and merge this documentation PR only after final-head `npm run docs:check`, CI and applicable review gates pass; then delete `docs/main-only-branch-policy`.
2. Reconcile #245, #246, #247, the diagnostic branch and Dependabot branch. Preserve active work and recovery evidence; no force deletion.
3. Verify the GitHub branch API, `git ls-remote --heads origin`, local branch list and pruned remote-tracking refs all contain only `main`. Until then, report `BLOCKED`, not `DONE`.

**Precedence:** [AGENTS.md](../../AGENTS.md), [Goal Map](../strategy/UNIVERSAL_AGENT_GOALMAP_2026-11-15.md), [Roadmap](../strategy/UNIVERSAL_AGENT_ROADMAP_2026-11-15.md), [Task Ledger](../../tasks/universal-agent-todo.md), [UA-002 Handoff](../handoffs/NEXT_SESSION.md).
