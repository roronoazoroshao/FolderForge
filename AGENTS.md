# FolderForge — Agent Working Agreement

**Source of truth for future implementation sessions (owner-approved strategic direction, 2026-11-15):**

1. [Universal Agent GOAL MAP](docs/strategy/UNIVERSAL_AGENT_GOALMAP_2026-11-15.md) — *why/what*, outcomes, no false claims.
2. [ROADMAP](docs/strategy/UNIVERSAL_AGENT_ROADMAP_2026-11-15.md) — milestone dependency / quality gates.
3. [PRODUCT + ARCHITECTURE SPEC](docs/superpowers/specs/2026-11-15-universal-agent-work-environment-design.md) — interfaces, boundaries, 18 acceptance criteria.
4. [IMPLEMENTATION PLAN](docs/superpowers/plans/2026-11-15-universal-agent-work-environment-implementation.md) — red→green→review steps for each task.
5. [TASK LEDGER](tasks/universal-agent-todo.md) — statuses, dependencies, next unblocked task.
6. [BASELINE STATUS](docs/status/UNIVERSAL_AGENT_STATUS_2026-11-15.md) — observed code/PR/runtime gaps, not proof of current live health.
7. [RECURSIVE MASTER PROMPT](docs/prompts/MASTER_IMPLEMENTATION_RECURSIVE_HANDOFF.md) and [NEXT SESSION](docs/handoffs/NEXT_SESSION.md) — every execution must leave an evidence-based continuation.

## Non-negotiable task loop

Read the current real branch/CI/worktree state. Choose **one** unblocked `UA-###` target, map one user-visible outcome to the exact AC and gate, write failing test first for behavior changes, implement smallest fix, run focused tests and applicable source/real-runtime checks, capture evidence and adversarial review, then open a bounded PR to **main**. After required checks/reviews pass, merge if authorized; verify main HEAD and record actual status. Never assume old PRs were merged or current source is deployed. Conclude with a copy-ready recursive next master prompt and update `docs/handoffs/NEXT_SESSION.md` + task ledger in the same reviewed change when possible.

**Main-only goal** = `main` is canonical. It does NOT permit skipping CI/required reviewers, forced merging, deleting unique commits/active PRs or recovery worktrees, or changing live privileged processes. Keep WIP until safely merged or explicitly retired under the single-branch invariant below; preserve unique work and recovery refs.

## Mandatory single-branch completion invariant

**At the end of every task/goal reported `DONE`, the repository must have exactly one branch: `main`.** This is stricter than merely treating `main` as canonical.

- A short-lived task branch is allowed while that task is actively being implemented/reviewed. Merge through the normal PR workflow; immediately after merge, verify the merge commit on `main`, verify remote auto-deletion (or safely delete the remote task branch), delete its local branch, and prune stale tracking refs.
- Before starting a new task, inspect the GitHub branch list and local refs. If previous non-main branches remain, resolve that branch debt first; do not accumulate branches across completed goals.
- At task closeout, **all** non-main branches count: feature, fix, hotfix, diagnostic, Dependabot/bot, stale and abandoned branches. There must be no open PR that still depends on a non-main head branch.
- Never bypass CI, required independent review, security/recovery gates, protected-branch rules or owner authorization to achieve a clean branch list.
- Never force-delete or discard a branch containing unique unmerged work, active PR work, recovery evidence or a required worktree. First merge it, or obtain an explicit, documented owner-approved retirement and verify unique commits/diffs are restorable from durable main/tag/PR/issue evidence. Closing a PR alone is not permission to discard its work.
- If any non-main branch cannot safely be merged or retired, preserve it and report the task/goal as **`BLOCKED`**, not `DONE`. Do not create the next task branch until the blocker is resolved.
- A task is **`DONE` only if** required gates passed, its work is merged into `main`, all other non-main branches have been safely resolved and deleted, and the final branch inventory has been verified.

**Required verification before every `DONE`:**
1. Before deletion, verify the remote head has not moved since its reviewed merge/retirement, and preserve dirty, untracked, stashed and linked-worktree changes; do not remove recovery worktrees.
2. GitHub repository branch API/UI (all pages) lists exactly `main`; `git ls-remote --heads origin` lists exactly `refs/heads/main`.
3. In the active local checkout, switch to `main`, fetch and prune, verify local HEAD equals the remote `main` SHA, `git branch --format='%(refname:short)'` lists exactly `main`, and `git branch -r` lists only `origin/main` (ignore symbolic `origin/HEAD`). If the checkout is unavailable, report `BLOCKED` rather than inventing proof.
4. Record the observed base SHA and pending closeout in the reviewed `docs/continuation/CURRENT_CONTEXT.md`. After merge, record the actual final `main` SHA and branch-inventory proof in a durable closeout receipt on the merged PR (or linked issue); reference it in the next reviewed context update. Do not open another branch solely to record the just-completed closeout.

Do not mark a goal complete based only on its own PR merge while another non-main branch remains. This invariant supersedes conflicting legacy branch-cleanup and DONE language; it does not supersede any CI, review, security or recovery gate.

## Platform, security and tooling

Maintain compatibility with existing Node/TypeScript/MCP/CLI/React stack. Use installed Superpowers (`using-superpowers`, writing-plans, worktrees, executing-plans, TDD, code review, verification), `agent-skills` (context, security, browser, docs, Git/CI) and Karpathy (surgical code/no extra abstractions). Discover actual connected tools/skills each turn; use GitHub, FolderForge, browser/Playwright, Figma, Adobe, Postman, Cloudflare, Notion or other connectors **only when relevant and available**. Do not fabricate an external provider/independent reviewer run or claim connected ChatGPT plugins are already runtime adapters.

One trusted principal+grant+workspace+capsule for every tool action; no trust in prompt-supplied identity. An arbitrary shell with the same host UID does not provide OS isolation. OpenHands-class coding must be proven by real live Web UI/trace/assertions; design-class work by editable source+preview+revision. Host/root authority requires a separate owner-granted broker, independent OS/security evidence and release gate, never by default.

Preserve owner safety: issue #118 isolation writer fencing and any detached recovery worktrees remain gated; do not restart/provision/force-clean the live host or do broad `git clean` to free space. Fail closed on missing audit, ownership, sandbox or capacity evidence. Use CI/ephemeral isolated workers for resource-heavy tests.

## Per-session main integration and stable continuation

**Default required outcome for each working session:** pick one small, independently reviewable, unblocked roadmap increment; run its evidence gates; merge its PR into `main`, verify the resulting SHA/ancestry, and safely resolve/delete all non-main branches under the invariant above. Prefer finishing an eligible existing PR over generating new branch debt. Do not call a session `DONE` based on a commit, open PR or green CI alone.

**Hard stop overrides the desired outcome:** never waive genuinely required independent reviews, CI, owner permissions, recovery controls or security gates just to satisfy a session's DONE target. If any prerequisite is unavailable, record `BLOCKED` with evidence, preserve unmerged commits/branch and name the smallest next unblocker. Do not create synthetic approvals or force-delete branches. A merge exception needs explicit, scoped, eligible owner authorization consistent with policy; no implicit waiver.

Read [`docs/continuation/MASTER_PROMPT.md`](docs/continuation/MASTER_PROMPT.md) (`PROMPT_ID=FF-RECURSIVE-01`) and [`docs/continuation/CURRENT_CONTEXT.md`](docs/continuation/CURRENT_CONTEXT.md) when present on `main`, otherwise from the active continuation PR branch. Every session **overwrites these same two files** in its reviewed scoped change; never accumulate dated prompt chains. Keep existing Goal Map, roadmap, task ledger, canonical UA-002 handoff and all applicable gates. The master prompt is a restart contract, not background execution.
