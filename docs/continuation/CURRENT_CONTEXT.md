# FolderForge — Rolling Session Context

**CONTEXT_ID:** `FF-RECURSIVE-01/STATE`
**CHECKED:** 2026-12-03 Asia/Ho_Chi_Minh (UA-002 candidate baseline)
**GOAL:** Advance the UA-002 Trusted Host run-context contract.
**STATUS:** UA-002 IN_PROGRESS. The static-credential increment is a source candidate. Verify its final PR receipt, exact CI and actual main inventory before concluding integration.
**MASTER:** [MASTER_PROMPT.md](MASTER_PROMPT.md)

## Observed source checkpoint

- Main baseline `e038e5e850a4124e143054d4302545279855cf1d`, package 3.2.4. [#256](https://github.com/roronoazoroshao/FolderForge/pull/256) merged directory-bound owner grants. [Exact PR CI 47029930754](https://github.com/roronoazoroshao/FolderForge/actions/runs/47029930754) and [main CI 47030824763](https://github.com/roronoazoroshao/FolderForge/actions/runs/47030824763) each completed 7/7. [#247](https://github.com/roronoazoroshao/FolderForge/pull/247) dependency security, [#250](https://github.com/roronoazoroshao/FolderForge/pull/250) CORE RULES, [#252](https://github.com/roronoazoroshao/FolderForge/pull/252) default owner auth and bulk deletion, [#253](https://github.com/roronoazoroshao/FolderForge/pull/253) single delete and terminal quota exemption, and [#254](https://github.com/roronoazoroshao/FolderForge/pull/254) stale writer fix also merged.
- #254 PR [exact CI 46842527814](https://github.com/roronoazoroshao/FolderForge/actions/runs/46842527814) 7/7; PR receipt records 100/100 focused main tests, build, real same-root Fleet deletion 200 and source sentinel preserved. Main push [46843432335](https://github.com/roronoazoroshao/FolderForge/actions/runs/46843432335) 6/7 successful; macOS Node22 cancelled. Recheck current CI.
- UA-001 source baseline merged #205, C0 operational HOLD. UA-002–022 not verified complete; do not infer functionality from revised docs. No live VPS action, release or root grant.
- New owner direction: [Goal Map](../strategy/UNIVERSAL_AGENT_GOALMAP_2026-11-15.md), [Roadmap](../strategy/UNIVERSAL_AGENT_ROADMAP_2026-11-15.md), [Spec](../superpowers/specs/2026-11-15-universal-agent-work-environment-design.md), [Plan](../superpowers/plans/2026-11-15-universal-agent-work-environment-implementation.md), [Ledger](../../tasks/universal-agent-todo.md). Preserve historic evidence/IDs.

## Deferred risk register

- **High / C0 operational:** #118 noncooperating writer fencing, process-tree recovery/crash consistency, off-host restore; #202 reviewer provenance (recheck actual source); #218 archived evidence. Keep fail-closed behavior, fixtures and approved recovery; no registry mutation, uncertified isolation or production claims. Scope these risks to affected operations; do not block unrelated safe source/fixture work.
- **Medium / Fleet lifecycle:** actual stale writes and unverifiable PID must refuse; child with current snapshot may see sibling records on independent shutdown; broader ownership, historical tunnel teardown and orphan credential crash boundary need follow-up. Preserve source and grants; do not force delete.
- **High / UA-002 authority:** production workspace reattachment, root-fd/path-swap resistance and whole-request lifetime binding are not established. Keep the candidate server-private and unwired; do not treat a point-in-time lookup or logical Fleet executor ID as an OS isolation or transport proof. Complete reattachment with fresh owner authority and fail-closed transaction/recovery tests before promoting C1; continue transport binding in UA-003. UA-003 must also attest effective child profile or require a safe restart before dispatch; a persisted desired profile alone is insufficient.
- **Medium / runtime:** full owner-authorized call-quota removal across non-terminal groups is a goal (UA-019), not shipped. Browser/client/GPU/display/Blender and third-party access depend on actual installation and support; no blanket availability.
- **CI:** prior push cancellation is not proof of regression or green main; verify new exact-head CI and fresh main integration.

## UA-002 increment — directory-bound Fleet owner grant

- Prior main checkpoint `c2977a23960d582107ecc0dea10719a8ddebeb66` (PR #255), push CI [47022250256](https://github.com/roronoazoroshao/FolderForge/actions/runs/47022250256) 7/7 success; only main and no open PR at that inspection. Source checkout is disposable. The old workstation [PR #219](https://github.com/roronoazoroshao/FolderForge/pull/219) was confirmed closed without merge. Preserve the unmerged workstation work.
- The scoped Trusted Host consent service now resolves the immutable grant identity from the existing private persisted owner store and Fleet ID. New grants bind canonical path plus device/inode/birth time, reject replaced directories and invalidated grants; old path-only records remain readable for revocation, not usable as new authority. See [security migration](../security.md). No new store or policy bypass.
- The grant context stays server-only. Upgrade must be owner-coordinated because legacy grants require fresh approval and running children/tunnels may be supervised to stop.
- Exact-head review/CI and integration evidence belong in the associated PR receipt. Local sandbox host tests fail on unsupported Unix sockets and missing safe /var/tmp; identical failures reproduced on unmodified main. No host mutation, deployment or recovery action.

## UA-002 candidate — static-credential Trusted Host run context

- The proposed server-private direct-host contract verifies the persisted Fleet record and owner grant, requires an active normal lease, and binds the authenticated static principal, session and expiry to an immutable opaque context. Re-resolution verifies the exact binding against current authority and rejects stale Fleet inventory or pending profile journals without adopting another writer’s state. Binding expiry is five minutes; the capsule ID is a logical recorded executor only, not proof of a healthy child or its applied configuration.
- UA-002 remains **IN_PROGRESS** pending production reattachment and remaining authentication modes and transports. The candidate carries no claim of transport or tunnel enforcement, OAuth support, OS isolation or a rebind API. Root-fd/concurrent path-swap safety and capsule binding remain unresolved. C0/C1/C2 status is unchanged. The final PR receipt will record exact candidate checks, review and integration evidence.
- The owner permanently authorized maximum safe parallel sub-agent work for independent tasks under the quality and authority rules in [CORE RULES](../../AGENTS.md) and [MASTER_PROMPT revision 35](MASTER_PROMPT.md).

## Next

Read actual main, CORE RULES and the latest merged PR receipt. Verify the UA-002 candidate's final evidence, then address the remaining production reattachment and authority gaps. Continue with UA-003 authenticated binding, UA-006 real chat first action and UA-019 Full Access. Golden A UA-007–010 Web; Golden B UA-011/012/021 Blender→Godot; UA-020 computer use, UA-022 editable 2D. No need to wait for ten-agent conformance to prove an authorized direct-host single-owner workflow; independent mode still requires OS proof. Follow [NEXT_SESSION](../handoffs/NEXT_SESSION.md). One temporary task branch, normal PR/review/CI, verified main-only cleanup. No operational mutation without owner authorization.
