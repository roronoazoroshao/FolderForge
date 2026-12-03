# FolderForge — Rolling Session Context

**CONTEXT_ID:** `FF-RECURSIVE-01/STATE`
**CHECKED:** 2026-12-03 Asia/Ho_Chi_Minh (pre-roadmap-PR baseline)
**GOAL:** Reconcile the owner vision: Universal Body for Any AI Agent.
**STATUS:** Roadmap revision / documentation only; no new runtime capability or gate certification. Verify final PR receipt, exact CI and actual main inventory before concluding integration.
**MASTER:** [MASTER_PROMPT.md](MASTER_PROMPT.md)

## Observed source checkpoint

- Main `eb8467c23298844c38f7116290e4b96500b62ba6`, package 3.2.4. Fresh Git remote branch inventory at inspection: only main, no open PR. [#247](https://github.com/roronoazoroshao/FolderForge/pull/247) dependency security, [#250](https://github.com/roronoazoroshao/FolderForge/pull/250) CORE RULES, [#252](https://github.com/roronoazoroshao/FolderForge/pull/252) default owner auth and bulk deletion, [#253](https://github.com/roronoazoroshao/FolderForge/pull/253) single delete and terminal quota exemption, [#254](https://github.com/roronoazoroshao/FolderForge/pull/254) stale writer fix all merged.
- #254 PR [exact CI 46842527814](https://github.com/roronoazoroshao/FolderForge/actions/runs/46842527814) 7/7; PR receipt records 100/100 focused main tests, build, real same-root Fleet deletion 200 and source sentinel preserved. Main push [46843432335](https://github.com/roronoazoroshao/FolderForge/actions/runs/46843432335) 6/7 successful; macOS Node22 cancelled. Recheck current CI.
- UA-001 source baseline merged #205, C0 operational HOLD. UA-002–022 not verified complete; do not infer functionality from revised docs. No live VPS action, release or root grant.
- New owner direction: [Goal Map](../strategy/UNIVERSAL_AGENT_GOALMAP_2026-11-15.md), [Roadmap](../strategy/UNIVERSAL_AGENT_ROADMAP_2026-11-15.md), [Spec](../superpowers/specs/2026-11-15-universal-agent-work-environment-design.md), [Plan](../superpowers/plans/2026-11-15-universal-agent-work-environment-implementation.md), [Ledger](../../tasks/universal-agent-todo.md). Preserve historic evidence/IDs.

## Deferred risk register

- **High / C0 operational:** #118 noncooperating writer fencing, process-tree recovery/crash consistency, off-host restore; #202 reviewer provenance (recheck actual source); #218 archived evidence. Keep fail-closed behavior, fixtures and approved recovery; no registry mutation, uncertified isolation or production claims. Scope these risks to affected operations; do not block unrelated safe source/fixture work.
- **Medium / Fleet lifecycle:** actual stale writes and unverifiable PID must refuse; child with current snapshot may see sibling records on independent shutdown; broader ownership, historical tunnel teardown and orphan credential crash boundary need follow-up. Preserve source and grants; do not force delete.
- **Medium / runtime:** full owner-authorized call-quota removal across non-terminal groups is a goal (UA-019), not shipped. Browser/client/GPU/display/Blender and third-party access depend on actual installation and support; no blanket availability.
- **CI:** prior push cancellation is not proof of regression or green main; verify new exact-head CI and fresh main integration.

## UA-002 increment — directory-bound Fleet owner grant

- Baseline main `c2977a23960d582107ecc0dea10719a8ddebeb66` (PR #255), push CI [47022250256](https://github.com/roronoazoroshao/FolderForge/actions/runs/47022250256) 7/7 success; only main and no open PR at inspection. Source checkout is disposable; remote owner workstation had unmerged local work, preserved.
- The scoped Trusted Host consent service now resolves the immutable grant identity from the existing private persisted owner store and Fleet ID. New grants bind canonical path plus device/inode/birth time, reject replaced directories and invalidated grants; old path-only records remain readable for revocation, not usable as new authority. See [security migration](../security.md). No new store or policy bypass.
- UA-002 is still **partial**: root-fd / concurrent path swap safety, authenticated principal/session/capsule binding, explicit safe reattachment/rename and transport enforcement are not established. The returned grant context is server-only; no client authority DTO. C0/C1/C2 remain unpromoted. Upgrade must be owner-coordinated because legacy grants require fresh approval and running children/tunnels may be supervised to stop.
- Exact-head review/CI and integration evidence belong in the associated PR receipt. Local sandbox host tests fail on unsupported Unix sockets and missing safe /var/tmp; identical failures reproduced on unmodified main. No host mutation, deployment or recovery action.

## Next

Read actual main, CORE RULES and latest merged PR receipt. Reconcile CI and baseline; complete remaining UA-002 persisted workspace/grant contract in safe scoped source/fixtures (first verify the directory-binding increment and its PR receipt), then UA-003 authenticated binding, UA-006 real chat first action and UA-019 Full Access. Golden A UA-007–010 Web; Golden B UA-011/012/021 Blender→Godot; UA-020 computer use, UA-022 editable 2D. No need to wait for ten-agent conformance to prove an authorized direct-host single-owner workflow; independent mode still requires OS proof. Follow [NEXT_SESSION](../handoffs/NEXT_SESSION.md). One temporary task branch, normal PR/review/CI, verified main-only cleanup. No operational mutation without owner authorization.
