# FolderForge — Rolling Session Context

**CONTEXT_ID:** `FF-RECURSIVE-01/STATE`
**CHECKED:** 2026-12-02 Asia/Ho_Chi_Minh
**GOAL:** Default Dashboard token auth, remove obsolete owner popup, and add confirmed bulk Fleet deletion.
**STATUS:** BLOCKED pending final-head CI and genuine non-author review; operational C0 HOLD.
**MASTER:** [MASTER_PROMPT.md](MASTER_PROMPT.md)

## Observed checkpoint

- Actual main `8cfbf2ae65be3f5ededdbb6162c6ce8a1664a34e` is #249 (Full/Danger + explicit signed Dashboard owner create). No automatic authority from SSH port forwarding. Direct service UID is not OS isolation.
- Owner explicitly selected default Dashboard token authentication and removing the outdated modal. Both CLI and foreground/service boot now share secure token default, preserve explicit `none` and existing credential, write private atomically; no automatic restart of a live tokenless Dashboard. The owner grants and backend checks remain unchanged. New Fleet still requires a signed owner browser and one Create & Start click.
- Bulk deletion (owner-authorized extension of #252, no new branch): signed same-origin owner, typed exact inventory, governed HIGH-risk tool, required audit, write-freeze, strict normal stop, port/known-process checks, stale-writer lock at every bulk stop write phase, managed credential cleanup and scoped grant revocation; project files untouched. Tunnel records are deliberately retained without teardown proof. RED 2 endpoint tests; focused GREEN 56/56; build/lint/architecture/docs passed. Added pinned Chromium confirmation regression; local browser unavailable. In-session adversarial review found legacy stop/fencing and tunnel gaps; bounded mitigations added, not independent approval or full OS proof. Lock only covers cooperating writers; #118 remains HOLD and crash between record removal and credential unlink can leave an orphan credential.
- RED initially 4 CLI, 1 UX and 1 README tests; migration RED 2. Focused final GREEN 64/64; build/typecheck, lint/docs/architecture checks passed. Disposable real foreground service probe initialized token auth, 0600, nonsecret state, unauthenticated GET /fleet 401, authenticated 200. Earlier full local suite 1551 passed, 51 skipped, 15 host/socket environment failures matching predecessor failures. Prior exact head passed pinned Chromium and dedicated owner/SSH workflows but CI failed 3 Node 22 third-party compatibility jobs. New head invalidates previous CI; rerun all checks. No production restart or worktree mutation.
- [#247](https://github.com/roronoazoroshao/FolderForge/pull/247) `b4f8e8fdae3d56cf12039c8962f03a15e656509c`: [final CI](https://github.com/roronoazoroshao/FolderForge/actions/runs/46819955090) 7/7, root/fixture audit 0, genuine nonauthor security approval still absent. [#250](https://github.com/roronoazoroshao/FolderForge/pull/250) main-only policy still blocked, must reconcile after #247. Four retired branches #245/#246/#248/#251 preserved in exact PR head refs. No additional archived branch should be revived without a bounded reviewed task.
- #118/#202 OPEN, #218 closed unmerged preserve recovery evidence; C0 HOLD: writer fencing, genuine independent review, crash/restart, off-host recovery/capacity. No live host, IPC, ARB/EBRA or production privilege changes.

## Next steps

Finish #247 security approval + merge and verify branch deletion, reconcile this bounded owner-UX change against current main, complete pinned Chromium and remaining checks + genuine approval, then #250 and verify only main. Do not report DONE for green CI or open PR alone. Maintain the canonical roadmap and UA-002 handoff unchanged.

**Precedence:** [AGENTS.md](../../AGENTS.md), [Goal Map](../strategy/UNIVERSAL_AGENT_GOALMAP_2026-11-15.md), [Roadmap](../strategy/UNIVERSAL_AGENT_ROADMAP_2026-11-15.md), [Task Ledger](../../tasks/universal-agent-todo.md), [UA-002 Handoff](../handoffs/NEXT_SESSION.md).
