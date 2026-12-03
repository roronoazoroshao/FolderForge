# FolderForge — Universal Agent Task Ledger (UA-001…UA-022)

**Decision baseline:** [Goal Map](../docs/strategy/UNIVERSAL_AGENT_GOALMAP_2026-11-15.md) → [Roadmap](../docs/strategy/UNIVERSAL_AGENT_ROADMAP_2026-11-15.md) → [Spec](../docs/superpowers/specs/2026-11-15-universal-agent-work-environment-design.md) → [Plan](../docs/superpowers/plans/2026-11-15-universal-agent-work-environment-implementation.md) → this ledger → [Current context](../docs/continuation/CURRENT_CONTEXT.md).
**Revision:** 2026-12-03. **Planning baseline:** main@1e72a1ad13722542928e7f9331829bf28ebe4e67, PR #260. UA-001 source baseline merged by #205; operational C0 HOLD. UA-002…UA-022 remain not verified as complete. Existing shipped tools are reusable foundations, not proof of end-to-end journeys. No historical FF/UA evidence erased.

## Current priority and status (2026-12-03)

- [#260 integration receipt](https://github.com/roronoazoroshao/FolderForge/pull/260) — merged `main@1e72a1ad13722542928e7f9331829bf28ebe4e67`, exact head `0c8b810909808ee9888f3e240df9cff3dd3d4359` and tested tree `c952df3b78ff019f72f3c396eda84537ca7f56ff`. [PR Strict CI 47073741852](https://github.com/roronoazoroshao/FolderForge/actions/runs/47073741852) 7/7, [owner consent visual 47073741884](https://github.com/roronoazoroshao/FolderForge/actions/runs/47073741884) 1/1; [exact main Strict CI 47075517893](https://github.com/roronoazoroshao/FolderForge/actions/runs/47075517893) independently rechecked terminal SUCCESS 7/7 on 2026-12-03. Receipt records candidate full local suite 1,759 total / 1,691 PASS / 15 same-name baseline environment FAIL / 53 skipped (exit 1), static checks and packaged stdio/HTTP PASS; independent internal reviews, no external GitHub APPROVED. Remote only main and zero open PRs rechecked; no operational promotion.

- **P0 — REMOVE ALL ARTIFICIAL LIMITS (owner priority): SOURCE/MAIN DONE.** [#259 final receipt](https://github.com/roronoazoroshao/FolderForge/pull/259) — P0 source/main acceptance verified on exact PR head `78a98fa313adc231bf6cde70ffe768caa52f40e7`, [Strict CI 47070196735](https://github.com/roronoazoroshao/FolderForge/actions/runs/47070196735) 7/7, [owner consent visual 47070196861](https://github.com/roronoazoroshao/FolderForge/actions/runs/47070196861) 1/1, [Remote-SSH 47070196803](https://github.com/roronoazoroshao/FolderForge/actions/runs/47070196803) 1/1; merged `main@f53bf5bceaf571ec79a62a867f3c1906c3ea3580` with identical tested tree `d9332e600bff4baafb8fda442974414995aa1aa5`, [exact main Strict CI 47071264511](https://github.com/roronoazoroshao/FolderForge/actions/runs/47071264511) 7/7 and [Remote-SSH 47071264458](https://github.com/roronoazoroshao/FolderForge/actions/runs/47071264458) 1/1. Receipt records 253/253 focused tests and local main full suite 1,749 total / 1,681 PASS / 15 FAIL (identical environment-failing names on exact previous main) / 53 skipped, exit 1; fresh build/typecheck/lint/architecture/docs and packaged stdio/HTTP smokes PASS. Independent internal reviews, not GitHub APPROVED. Exact remote/local main-only cleanup and zero open PRs were verified at receipt time. No live host mutation, C0/C1/C2 promotion or real external-client proof; #219 untouched. Maintain the P0 invariant; UA-019 remains real-client capability conformance.
- [#258 final receipt](https://github.com/roronoazoroshao/FolderForge/pull/258): exact PR head `3b757626257022c86349a1c3b71af93df3619321`, [Strict CI 47064489985](https://github.com/roronoazoroshao/FolderForge/actions/runs/47064489985) 7/7 and [owner consent visual 47064489861](https://github.com/roronoazoroshao/FolderForge/actions/runs/47064489861) 1/1; merged `main@ac531e5062067da0a3013b5e4bd21b4d97e76751`, [exact main CI 47065586050](https://github.com/roronoazoroshao/FolderForge/actions/runs/47065586050) 7/7. Receipt records 230/230 focused tests, main full suite 1,735 total / 1,667 pass / 15 same-name baseline/environment failures / 53 skip, nonzero local full-suite exit, and successful build/typecheck/lint/architecture/docs. Independent internal source reviews, not GitHub APPROVED; remote only main and no open PR at that receipt. No operational gate promotion; preserve #219.

- #247 security, #250 CORE RULES, #252 owner access/bulk-delete, #253 single-delete + terminal call-quota exemption, #254 stale-writer correction all merged. #254 exact PR CI 7/7, main build and 100/100 focused tests, actual same-root Fleet deletion PASS (PR receipt); post-merge CI [46843432335](https://github.com/roronoazoroshao/FolderForge/actions/runs/46843432335) 6/7 success, macOS Node 22 cancelled. Recheck exact main/CI before code.
- [#256](https://github.com/roronoazoroshao/FolderForge/pull/256) merged directory-bound owner grants. [Exact PR CI 47029930754](https://github.com/roronoazoroshao/FolderForge/actions/runs/47029930754) and [main CI 47030824763](https://github.com/roronoazoroshao/FolderForge/actions/runs/47030824763) each completed 7/7. The old workstation [PR #219](https://github.com/roronoazoroshao/FolderForge/pull/219) was confirmed closed without merge. Preserve its unmerged workstation work.
- [#257 final receipt](https://github.com/roronoazoroshao/FolderForge/pull/257) verifies merged server-private direct-host context for static credentials (current Fleet/grant/lease plus immutable opaque principal/session/expiry). [Exact PR CI 47056616297](https://github.com/roronoazoroshao/FolderForge/actions/runs/47056616297) and [merge SHA push CI 47057678052](https://github.com/roronoazoroshao/FolderForge/actions/runs/47057678052) independently checked terminal success 7/7. The logical recorded executor is not evidence of applied child profile.
- **UA-002 reattachment merged increment (#258):** owner-only authenticated loopback Dashboard `POST /fleet/:id/reattach` with exactly `{previousRequestId,projectPath}`; preserve ID only for a canonical rename of the same directory, fully stopped static token/API-key Trusted Host Fleet, no historical managed tunnel or known recorded port exposure. Return fresh credential and grant ID, never start. Durable owner-consent fence before CAS-revoke, fresh generation grant, journal path/credential publication. Grant invalidation and fence survive `PREPARED` rollback. Owner recovery is explicit (inspect, rename same directory back if appropriate, reapprove/rotate); lost `COMMITTED` response requires rotation. Abandoned lock fails closed pending owner investigation. Point-in-time fingerprint, real host crash/recovery and root-fd/path-swap risks remain; see [security contract](../docs/security.md).
- **UA-003 request-binding merged increment (#258):** legacy HTTP OAuth session requires equal verified authorization claims, not just principal ID; changed rights require a fresh session. Unverified `auth:none` headers cannot become a credential principal. Full authenticated MCP transport/request/fleet binding and effective executor authority remain pending. Source CI/merge substantiated by #258 final receipt; no live host proof. No C0/C1/C2 certification or real external chat action.
- Continue UA-002, UA-003, UA-006 and UA-019. **Merged bounded source increments (#260; no operational certification):** UA-002 rejects authorization-time Fleet reads when a Fleet writer lock or lock reclaim is in progress rather than adopting potentially stale state; UA-003 enforces shared MCP resource visibility parity under verified legacy OAuth and hidden/insufficient scope; UA-019 fixes effective nested tool-group classification used by Capsule policy so dispatcher routing cannot alter the authorized target group. Retain hard denies and original scopes. UA-006 adds source-only lifecycle evidence truthfulness: clear stale verification on recorded runtime start/rebind; match OAuth client and audit timestamp against the new recorded PID/epoch, and label observed tool-call attempts as traffic rather than completed first action. CONNECTED is an authenticated-traffic observation only: shared project audit lacks per-executor provenance, policy-success/result delivery and proof the real external client actually sees the result. These source/fixture increments have independent internal review, exact PR/main CI and merge proof in #260; they do not complete the larger UA tasks. Use the current owner-trusted flow and reusable code. The owner permanently authorized maximum safe parallel sub-agent work for independent tasks under [CORE RULES](../AGENTS.md) and [MASTER_PROMPT revision 37](../docs/continuation/MASTER_PROMPT.md).
- **Follow-up source candidate (pending exact PR/main verification):** UA-002/003 reject stale authenticated token/OAuth project context before dispatch and recheck the canonical root immediately before the handler. Owner, local stdio and unscoped direct behavior is preserved; previously scoped stateful sessions must reconnect after switching roots (or switch back). This is a point-in-time guard, not immutable per-request Fleet grant binding; fresh sessions can bind the new active workspace and handlers may still consult mutable state after an await. UA-003 rejects malformed JWT subject and NUL-delimiter ambiguity in effective subject/client identity without rekeying valid principals. Historical synthetic `anonymous-subject` or formerly ambiguous records are not automatically reassigned/deleted; owner-audited provenance review is needed. MCP task retention now refuses cancelled/expired pre-dispatch continuations, discards late progress/results/errors, and deletes already-expired persisted tasks before restart failure handling can renew TTL. Existing TTL is protocol retention, not a usage or count quota. This does not attest credential/lease lifetime, terminate non-cooperative handlers, or retract in-flight notifications. Fleet tunnel stop now fences the durable STOPPING state before signaling (including shutdown), retains PID/session/lease until the recorded supervisor is observed absent, restores the cached fence on failed settlement, and refuses conflicting starts/authority changes while unverified. A failed post-spawn exit subscription also preserves the uncertain supervisor. API/audit and Mission Control report stop requested versus observed supervisor cessation; retry remains available. This does not attest descendants/exposure teardown or the effective running-profile authority. Prior-process session handles are not actionable after reload; missing PID remains fail-closed and may need owner recovery.

- Golden A: UA-007–010 Web coding/real E2E/repair. Golden B: UA-011/012/021 Blender editable asset→Godot playable/export. These outrank optional ten-agent scale/benchmark/Figma. UA-020 desktop and UA-022 2D extend the same body, not prerequisites for a native headless Blender operation. Actual external-client acceptance remains blocked pending full authenticated request/grant/lease binding and effective child executor authority (UA-002/003). No production caller currently wires the server-private `WorkspaceContextResolver` to transport dispatch in the baseline; its logical executor identity is not child health, effective profile or OS proof. Finish the relevant authority slice before authentic UA-006 chat-web initialize/tools/list/tools/call/result and redacted first-action receipt; UA-019 also requires repeated real-client operations across installed/granted groups. Golden A (UA-007→008→009→010) needs actual Chromium DOM/input, client-visible image, managed app port/ownership, functional API/browser assertions and source-linked trace, seeded failure → client repair → same assertion PASS. Golden B (UA-011→012→021) needs supported installed Blender/version discovery, actual editable .blend/create/reopen and client-visible render/revision/GLB proof, then installed Godot/bridge, real game input and asserted state, client-visible screenshot and actual supported build/export with templates. Existing browser/Godot code is reusable foundation, not completed Golden evidence. Headless Blender does not require desktop GUI, Figma or ten independent agents; parallel Web/creative work after shared prerequisites and applicable mode authority. No real host install/deploy/credential/owner workstation action on source fixtures.
- UA-019 validates actual external-client use across all applicable authorized tool groups after P0, retaining hard security, OS/resource and protocol boundaries.
- #118 writer fencing/recovery/process tree, #202 reviewer provenance (verify actual current source), #218 archived evidence remain tracked. No host/recovery/exposure mutations or release claims.

Historical checkpoints below retain their original as-of-date facts; do not treat their old branch/CI/blocked-next statements as current.

## Verified post-merge checkpoint — 2026-11-17

- PR #205 [merged](https://github.com/roronoazoroshao/FolderForge/pull/205) into `main@59b1c3d9475a082b7770d60767d7a9e88a32226c`, source head `2c3a3f5`; local fetched main ancestry verified.
- [Exact-head PR CI](https://github.com/roronoazoroshao/FolderForge/actions/runs/43735493128): 7/7 successful jobs. Fresh local focused Vitest: 7/7 suites and 54/54 tests passed, exit 0.
- [Post-merge main CI](https://github.com/roronoazoroshao/FolderForge/actions/runs/44043297477) was **in progress** when authored; independently fetch final status.
- Review exception: **no qualified independent APPROVED**; merge commit expressly records owner-directed risk acceptance for docs/tests-only scope. **No C0 certification, production deployment or live OS isolation inference.**
- Host: 65G disk available (86% used), swap ~4/4G used; 24 active registry entries, 22 unverifiable + 2 missing worktree. Recovery [#118](https://github.com/roronoazoroshao/FolderForge/issues/118) remains OPEN. Preserve all records.
- Next conditional source target **UA-002** (identity / persisted owner grants), inspect draft #200; no upstream #200/#203 auto-merge and no C1 pass until C0 gate closure.

## Status legend

- `PLANNED` = specification only, not started; `IN_PROGRESS` = work performed, no passed gate yet; `SOURCE_TESTED` = source checks on exact SHA; `E2E_VERIFIED` = actual runtime/browser/creative checks; `MERGED_MAIN` = actual merge and new `main` SHA confirmed; `LIVE_VERIFIED` = explicit operator runtime proof; `BLOCKED` = verified missing prerequisite.
- An unchecked checkbox stays unchecked until ALL acceptance and relevant gate proof exists. `CI success` alone never certifies OS isolation, production or creative design quality.
- **Next target:** Close remaining authority/transport and real owner-host proof gaps before UA-006/019 conformance. P0 source/main acceptance is complete. Keep operational C0 HOLD and do not claim C1/C2 passed until applicable gates close. No forced host recovery; dates are targets only.

## Target matrix and dependencies

| ID / phase | One focused deliverable | Depends on | Gate / AC | Existing modules / FF mapping | State |
| --- | --- | --- | --- | --- | --- |
| UA-001 / M0 | Source+contract baseline/risk | — | C0 | FF-001–003 (#162–164) | SOURCE_TESTED + MERGED_MAIN #205; operational HOLD |
| P0 / immediate | No artificial usage/count/inventory/tier gates, safe migration | Actual baseline | Source P0 acceptance | Registry, admission, config/API/UI, inventory, all runtimes | SOURCE_TESTED + MERGED_MAIN #259; source acceptance DONE; no host rollout |
| UA-002 / M1 | Immutable context + persisted owner grants | P0, UA-001 | C1 / AC02 | FF-004–006/013 (#165–167, #174), current grant store | IN_PROGRESS — directory-bound grants #256 and static context #257 merged; stopped static-Fleet reattachment merged #258; real host acceptance and lifetime path safety pending |
| UA-003 / M1 | Authenticated MCP stdio/HTTP request scope | UA-002 | C1/C3 / AC01–03,05 | FF-007/008 (#168/169), transports | IN_PROGRESS — legacy OAuth authorization-context equality and auth:none principal fix merged #258; full transport/credential/session/effective executor authority pending |
| UA-004 / M6 | Verified OS capsule or unavailable | UA-002 | C2 / AC04,16 | FF-009 (#170), sandbox/capsule | PLANNED |
| UA-005 / M6 | Two-principal OS negative suite/revoke | UA-003, UA-004 | C1/C2 / AC02–04,06 | FF-009/013 (#170/#174) | PLANNED |
| UA-006 / M1 | Actual chat-web connect → discovery → first action | UA-003; UA-004/005 for isolated mode | C3 / AC01,08,14 | FF-010–018 (#171–179), Fleet/onboarding | PLANNED |
| UA-007 / M2 | Real browser observe/input + client sees screenshot | UA-006; applicable mode | C4 / AC09,11,14 | Playwright, FF-034/035 (#196/197) | PLANNED |
| UA-008 / M2 | Live app process/port/preview | UA-006, UA-007 | C4 / AC09 | FF-029 (#190), process | PLANNED |
| UA-009 / M2 | API/browser E2E + evidence | UA-007, UA-008 | C4 / AC09,15 | FF-025/029 (#186/#190), proof | PLANNED |
| UA-010 / M2 | Golden A: seeded Web bug detected/repaired/retested by real AI | UA-009 | C4 / AC10 | FF-029 (#190), external agent/tools | PLANNED |
| UA-011 / M4 | Native Blender discovery and editable operation | UA-006; applicable mode | C5 / AC12,14 | child MCP/process/artifact | PLANNED |
| UA-012 / M4 | Blender .blend/render/revise/export GLB | UA-011 | C5 / AC12,13,15 | proof/artifact, Blender | PLANNED |
| UA-013 / M6 | Owner UI status/evidence parity | UA-006, UA-009 | C3/C4 / AC08,15 | FF-019–025 (#180–186), Mission Control | PLANNED |
| UA-014 / M6 | Ten verified slots, safe capacity/admission | UA-003/004/005 | C6 / AC05–07 | FF-031 (#192), capsule | PLANNED |
| UA-015 / M6 Advanced | Scoped host capability broker | UA-004/014 + owner threat review | C8 / AC16 | FF-036/037 (#198/199) | PLANNED / ADVANCED |
| UA-016 / M6 | Cross-app/agent artifact handoff | UA-010/012/021/014 | C7 / AC15 | workflow/proof | PLANNED |
| UA-017 / M6 | Neutral benchmark/pilot | UA-010/012/016 | C7 / AC17 | existing benchmarks | PLANNED |
| UA-018 / M7 | Release attestation, canary/rollback | UA-013/014/017/019/020/022 + operator | C8 / AC18 | FF-033 (#194), #118 conditional | PLANNED |
| UA-019 / M1 | Actual external-agent Full Access conformance across installed/granted tool groups | P0, UA-003; UA-006 for C3 claim | C3 / AC19 | registry, Fleet, adapters and effective capability diagnostics | PLANNED |
| UA-020 / M3 | Native/desktop computer use + before/after screenshot | UA-006; applicable mode | C7 / AC20 | child MCP/process/artifact | PLANNED |
| UA-021 / M5 | Golden B: Blender → Godot real asset/playtest/build | UA-012 | C7 / AC21 | Godot addon/adapter/game tools | PLANNED |
| UA-022 / M4 | Free/local editable 2D asset + export/revision | UA-011 shared creative contract | C5 / AC22 | native app/process/artifact | PLANNED |

**Parallel work:** after UA-006, Web and native Blender can proceed on verified owner-trusted direct mode without waiting for ten isolated agents. UA-004/005 are mandatory before isolated claims. P0 source proof precedes roadmap work; UA-019 must pass before claiming real-client Full Access across all applicable installed/granted groups. Report actual provider/host constraints. Desktop GUI and Figma are not prerequisites for a verified Blender headless workflow.

## Exact acceptance criteria → task traceability

| Spec AC | Owner task(s) |
| --- | --- |
| UA-AC01 | UA-003, UA-006 |
| UA-AC02 | UA-002, UA-003, UA-005 |
| UA-AC03 | UA-003, UA-005 |
| UA-AC04 | UA-004, UA-005 |
| UA-AC05 | UA-003, UA-014 |
| UA-AC06 | UA-005, UA-014 |
| UA-AC07 | UA-014 |
| UA-AC08 | UA-006, UA-013 |
| UA-AC09 | UA-007, UA-008, UA-009 |
| UA-AC10 | UA-010 |
| UA-AC11 | UA-007 |
| UA-AC12 | UA-011, UA-012 |
| UA-AC13 | UA-012 |
| UA-AC14 | UA-006, UA-007, UA-011, UA-020, UA-021, UA-022 |
| UA-AC15 | UA-009, UA-012, UA-013, UA-016, UA-020, UA-021, UA-022 |
| UA-AC16 | UA-004, UA-015 |
| UA-AC17 | UA-017 |
| UA-AC18 | UA-018 |
| UA-AC19 | UA-019, UA-006 |
| UA-AC20 | UA-020 |
| UA-AC21 | UA-021, UA-012 |
| UA-AC22 | UA-022 |

Every AC must be proven by the spec's observable oracle, not merely by assigned tasks. This table prevents a shorthand range such as `AC01–03` from concealing missing coverage.

## Detailed DONE requirements

Each task is DONE only when its [execution card in the plan](../docs/superpowers/plans/2026-11-15-universal-agent-work-environment-implementation.md) is satisfied: **one red test (where behavior changes), minimal green implementation, exact test output, issue/PR evidence, no unresolved security blocker, reviewed and actually merged main commit if `MERGED_MAIN` is asserted**.

- [x] **P0** — source/main acceptance verified by final receipt #259: mechanisms removed, migration/regression tests, independent source review, exact PR/main CI and cleanup. Owner-host rollout and UA-019 real-client work separate.
- [ ] **UA-001 / C0 operational closure remains OPEN** — code baseline merged in [PR #205](https://github.com/roronoazoroshao/FolderForge/pull/205), `main@59b1c3d9475a082b7770d60767d7a9e88a32226c`. Source PASS 54 focused tests and exact-head CI 7/7; **do not mark whole C0 DONE**: independent security review, off-host recovery/restore proof, capacity and #118 boundaries still outstanding. Independent GitHub review was absent and source-only merge exception was recorded in commit. See [2026-11-17 handoff](../docs/handoffs/NEXT_SESSION.md).
- [ ] **UA-002** — Workspace/grant authority and rename/stale/revoke tests; C1.
- [ ] **UA-003** — stdio/HTTP principal-per-call binding; C1/C3.
- [ ] **UA-004** — Verified capsule OS boundary or capability unavailable; C2.
- [ ] **UA-005** — 2-agent cross-root negative matrix and revoke; C1/C2.
- [ ] **UA-006** — Real first verified action and truthful connection; C3.
- [ ] **UA-007** — Playwright isolated browser observe/act and denied targets; C4.
- [ ] **UA-008** — Live app preview lifecycle and port ownership; C4.
- [ ] **UA-009** — Functional browser E2E plus proof pack; C4.
- [ ] **UA-010** — Actual fix/retest seeded regression; C4.
- [ ] **UA-011** — Real Blender native discovery and editable operations; C5.
- [ ] **UA-012** — Blender editable .blend + render + revision + GLB export; C5.
- [ ] **UA-013** — Owner UI status and proof parity; C3/C4.
- [ ] **UA-014** — 10-principal isolation/concurrency under sized fixture; C6.
- [ ] **UA-015** — Advanced host broker under owner security gate; C8.
- [ ] **UA-016** — Explicit cross-agent artifact handoff; C7.
- [ ] **UA-017** — Neutral benchmark and go/no-go record; C7.
- [ ] **UA-018** — Safe rollout, restore and attestation; C8; full release requires all relevant gates and UA-019/020/022, otherwise scope release claim to verified subset.
- [ ] **UA-019** — Real external-client Full Access conformance across applicable installed and owner-granted tool groups after P0; C3.
- [ ] **UA-020** — Real authorized desktop/window input and accessible before/after image; C7.
- [ ] **UA-021** — Golden B: Blender asset into playable Godot, screenshot, build/export; C7.
- [ ] **UA-022** — 2D editable source, visual revision, export; C5.

## Integration policy: main as canonical, not main-at-any-price

- **Target end state:** code reviewed, CI green, task-specific proof, permitted PR merge into `main`; one permanent branch main; verify local/remote main-only as required by CORE RULES.
- **Never:** force merge on failing CI, waive required reviewers, alter branch protections, delete unmerged unique commits, remove archived/detached recovery worktrees, auto-clean disk/restart production to make the graph look tidy.
- **Branch cleanup:** after merged PR confirmed and no unique work against main, delete merged task local/remote branches, prune tracking refs and task worktrees, sync main, verify full GitHub pagination, git ls-remote, local refs/tree/worktrees. Process eligible Dependabot work before cleanup; never delete active/unmerged or detached recovery work just for main-only. If cleanup blocked, report PARTIAL.
- **Last task deliverable:** write next task handoff in [NEXT_SESSION](../docs/handoffs/NEXT_SESSION.md) and output the recursive master prompt tail. A DONE statement without that handoff is incomplete as a session, even if code passed tests.

## UA-001 C0 exact-head verification checkpoint — 2026-11-15 (Asia/Ho_Chi_Minh)

- GitHub `main@2d3e83f789884094d2805a7f2df061711e151203` matches fetched `origin/main`; PR #205 was OPEN/non-draft/mergeable, branch `chore/ua-001-compat-baseline-20261115@e1e31d84a92facb914628bd3327229b50bef27e5` with clean working tree before this handoff-only edit. Any new documentation commit advances HEAD; check CI again.
- [Exact checked-head CI run 43729853827](https://github.com/roronoazoroshao/FolderForge/actions/runs/43729853827): completed SUCCESS, **7/7 check-runs SUCCESS** on `e1e31d84a92facb914628bd3327229b50bef27e5`. Ubuntu Node 22 job steps include typecheck/lint/architecture/docs, real Docker isolation *fixture*, unit/integration tests, coverage, fuzz/stress, build, package and MCP smokes; none establish deployed host isolation.
- PR diff inspected across five files; CLI tests use `tsx` source entry and pin fixture version `3.2.4`; package smoke runs separately in CI. No new P0/P1 code defect identified and **no runtime source edit** proposed.
- One author `COMMENTED` review, no independent `APPROVED`, no review threads and no named review request. [Request for eligible independent reviewer](https://github.com/roronoazoroshao/FolderForge/pull/205#issuecomment-6896836022) is a comment, not approval. Branch-protection read 403; empty rulesets do not establish a waiver. **No merge; C0 HOLD.**
- Host inspected at disk display 100% (~2.5 GiB available), swap 4085/4095 MiB consumed, 24 managed isolations (some unverifiable), and [issue #118](https://github.com/roronoazoroshao/FolderForge/issues/118) OPEN. Avoid full host suite, registry mutations, worktree cleanup, host/root privilege and production actions. Next target remains UA-001; UA-002/C1/UA-AC02 is conditional on legitimate C0 PASS and verified merged main.

## UA-001 C0 recursive inspection — 2026-11-15 (Asia/Ho_Chi_Minh)

- **Source before this documentation update:** GitHub `main` and fetched `origin/main` = `2d3e83f789884094d2805a7f2df061711e151203`; clean branch and PR #205 exact HEAD = `2226792b8556ff56b493c5f6c71516e10a241690` (4 commits ahead, 5 changed files, 0 behind; no runtime edits). `git diff --check` and `git diff --check origin/main...HEAD` both exit 0. This handoff update may create a **new SHA**; do not apply previous CI to it.
- **CI at inspection:** [run 43731081784](https://github.com/roronoazoroshao/FolderForge/actions/runs/43731081784), HEAD `2226792b`, **7/7 check-runs completed SUCCESS**, run completed/success at 2026-11-15T15:46:53Z; an earlier in-session check had Ubuntu Node 22 still running. Prior [run 43729853827](https://github.com/roronoazoroshao/FolderForge/actions/runs/43729853827) is 7/7 SUCCESS only for `e1e31d8`. Current-head success must be checked again before merge.
- **Review/policy:** PR #205 OPEN/non-draft/mergeable=true/not merged; 1 author `COMMENTED`, **0 independent APPROVED**, review threads `[]`, requested reviewers `[]`. Branch protection GET 403 and repo rulesets `[]` are **insufficient to establish a waiver**. Existing [reviewer invitation](https://github.com/roronoazoroshao/FolderForge/pull/205#issuecomment-6896836022) is a comment, not approval. No named eligible reviewer was substantiated/requested.
- **Review:** Checked the exact 5-file CLI/fixture/docs-only PR against C0; no newly demonstrated P0/P1 defect. RED (`ENOENT` missing fixture), GREEN (3 CLI PASS), 7 suites / 54 focused PASS and earlier local static PASS are *historical*. No current local focused tests/typecheck/lint/architecture run on `2226792b`; latest current host has 2.5 GiB free, 100% disk display, swap 4095/4095 MiB used, 24 managed isolation entries including `ISOLATION_HEALTH_UNVERIFIABLE`; #118 OPEN. Use GitHub Actions for heavy verification.
- **Status:** SOURCE_TESTED / C0 HOLD; preserve branch, PR and recovery records. **No UA-002 implementation** until qualified independent security/code review, known applicable branch policy, exact FINAL HEAD CI, authorized PR merge and independently fetched main SHA/ancestry. Recursion: update status and `docs/handoffs/NEXT_SESSION.md`; copy the complete NEXT MASTER PROMPT for an explicit next chat.

## UA-001 C0 live recheck — 2026-11-15T23:02+07:00 (pre-handoff snapshot)

- **Exact live source:** GitHub `main@2d3e83f789884094d2805a7f2df061711e151203` = fetched local `origin/main`; GitHub PR #205 and clean local branch `chore/ua-001-compat-baseline-20261115@b04c95cebb70f085e8f76844103f4781a53343b4` match. `git merge-base origin/main HEAD` = main; `git rev-list --left-right --count origin/main...HEAD` = `0 5`; five PR files, no production runtime. This record is **before** any new handoff commit. A subsequent documentation commit gets a DIFFERENT SHA requiring its own CI.
- **CI at the exact pre-handoff head:** [workflow 43732071581](https://github.com/roronoazoroshao/FolderForge/actions/runs/43732071581) = `completed/success`, attempt 1, head `b04c95cebb70f085e8f76844103f4781a53343b4`, updated 2026-11-15T15:56:09Z; **seven of seven individual check-runs `completed/success`**:
- `macos-latest / Node 22`: `completed/success`.
- `macos-latest / Node 24`: `completed/success`.
- `ubuntu-latest / Node 22`: `completed/success`.
- `ubuntu-latest / Node 24`: `completed/success`.
- `windows-latest / Node 22`: `completed/success`.
- `windows-latest / Node 24`: `completed/success`.
- `Pinned Chromium visual baseline and responsive layout`: `completed/success`.
- Ubuntu Node 22 job `132866505032` shows `success` for typecheck, lint, architecture, docs/version, actual Docker isolation **CI fixture**, tests, coverage, property/fuzz, child-MCP stress, build, packaged CLI and stdio/authenticated HTTP MCP smokes, production and full dependency audits. Other platform-specific steps may be `skipped`; a passed matrix job does not mean every possible step ran. No deployed-host OS/root grant, production app, or ten-independent-agent runtime was tested.
- **Adversarial diff:** `tests/contracts/legacy-commands.test.ts` launches `node --import tsx src/main.ts`, checks v3.2.4 source CLI/help and rejects four invalid/unsafe invocations. `tests/fixtures/ua-001-cli-baseline.json` matches `package.json` version `3.2.4`; packaged `dist/main.js` runs in CI smoke, not that source test. No high-confidence new P0/P1 flaw demonstrated. Historical RED was fixture `ENOENT` (3 failures), GREEN 3/3, combined focused 7 files / 54 tests PASS. Those local tests/typecheck/lint/architecture were **not rerun in this inspection**.
- **Review/security gate:** PR #205 OPEN, non-draft, unmerged, mergeable reported true. One author `COMMENTED` review; **zero qualified nonauthor `APPROVED`**, zero review threads and zero requested individual/team reviewers. [Reviewer invitation](https://github.com/roronoazoroshao/FolderForge/pull/205#issuecomment-6896836022) is merely an issue comment. GitHub branch-protection endpoint 403; repository rulesets `[]` do not establish that C0 review/policy can be waived. No validated named independent reviewer exists to request; no self-approval or merge.
- **Host/security:** local `df -h /`: `/dev/sda2` 457G total, 431G used, 2.4G available, 100% display; `free -m`: swap 4095/4095 MiB consumed. FolderForge `isolation_list`: 24 active managed entries, some `ISOLATION_HEALTH_UNVERIFIABLE`; [#118](https://github.com/roronoazoroshao/FolderForge/issues/118) OPEN. No heavy local suite, registry rewrite, recovery worktree cleanup, production restart/deploy or host/root authority operation. Connector `danger` setting is not owner authorization.
- **Other PRs:** #200 remains OPEN/DRAFT on main at `1909dfdac647acd1cffeb309ce8fb9731174c75e`; #203 remains OPEN/DRAFT stacked on `feat/ff-v2-foundation` at `898fbabd1e23885f28291545495a8f978a7b2dd5`.
- **Verdict:** UA-001 **SOURCE_TESTED / C0 HOLD**, not DONE. Remaining: genuine qualified nonauthor security/code APPROVED, verified applicable branch policy, exact **FINAL** PR-head CI SUCCESS after any further commit, authorized normal merge, then GitHub `main` SHA and ancestry verification. UA-002 / M1 / C1 / UA-AC02 remains blocked. Preserve PR, branch and recovery evidence.

## UA-001 C0 recheck — 2026-11-15T23:23:15+07:00 (pre-documentation update)

- **Real source:** fetched origin/main and live GitHub main = `2d3e83f789884094d2805a7f2df061711e151203`; clean local HEAD and GitHub [PR #205](https://github.com/roronoazoroshao/FolderForge/pull/205) = `b6d0e7a239e49c4842e84d63d91232448c0ac1db`; base merge point = main, behind 0/ahead 6. Exactly five changed files; no production runtime changes.
- **Exact-head GitHub CI now completed:** [run 43733545910](https://github.com/roronoazoroshao/FolderForge/actions/runs/43733545910) on `b6d0e7a239e49c4842e84d63d91232448c0ac1db` = `completed/success`, **7/7 individual jobs completed/success** (macOS/Ubuntu/Windows Node 22/24 and pinned Chromium). Ubuntu Node 22 job 132871059167 passed source/static/CI Docker isolation fixture, test/coverage, fuzz/stress, build, packaging, MCP stdio/authenticated HTTP smoke and dependency audits. Platform-specific steps skipped elsewhere are NOT evidence of execution. CI does not certify deployed-host OS isolation.
- **Adversarial review and policy:** existing author COMMENTED self-review only; zero nonauthor APPROVED, review threads and requested reviewers empty. GitHub protection detail API = 403; rulesets = []; neither means review waiver. No eligible named nonauthor verified, so no synthetic approval/request or merge.
- **Read-only host state:** disk 457G/431G used/2.4G available (100% displayed), swap 4055/4095 MiB used, 24 active managed isolations with unverifiable health, #118 still OPEN. No cleanup, root/host privilege, production change or heavy local verification. This session directly ran read-only git/host checks and `git diff --check` (exit 0); historical local focused 54-test Vitest and typecheck/lint/architecture were **not** rerun. A new documentation-only commit will have a NEW SHA requiring fresh CI.
- **Gate:** **UA-001 SOURCE_TESTED / C0 HOLD**, checkbox remains unchecked; independent qualified approval, policy evidence, authorized merge and independently verified new main SHA still missing. UA-002/M1/C1/AC02 remains conditional; do not implement. Preserve PR #205, #200/#203 drafts, working branch and all recovery records.

## DX-002A proposed source increment — 2026-11-24

- Owner-confirmed independent onboarding track (G1/G8, M0; related to AC01/AC08, neither promoted). DX-001 remains separately proposed in [PR #216](https://github.com/roronoazoroshao/FolderForge/pull/216); DX-003 and DX-002B–E remain backlog. This append is separate from the #215 checkpoint and #216 DX table hunks; reconcile their statuses after reviewed integration.
- **SOURCE_TESTED, integration pending:** base `567ce3f4974a011e90625693793d23a82347d447`. Missing tunnel-client discovery now names PATH, saved receipt and managed binary location, explicit path/environment override and install-only verification. Automatic installation failure retains its cause. No discovery precedence, executable inspection, grant, auth, installer verification or process lifecycle change.
- Disposable checkout, Node 22.22.1/npm 9.2.0: two new regression cases failed before implementation (missing PATH guidance); after implementation/refactor, focused OpenAI tunnel CLI and dashboard suites passed 25/25, exit 0; root and frontend locked install, typecheck, focused lint, architecture/docs checks and build passed. Exact-head CI and independent review remain required; full local test suite not run. No active tunnel, host recovery lock or isolation registry was modified. Test fixtures are not OS-isolation or live-tunnel evidence.
- Operational C0 HOLD ([#118](https://github.com/roronoazoroshao/FolderForge/issues/118)); [#202](https://github.com/roronoazoroshao/FolderForge/issues/202) OPEN. No UA, AC, milestone or gate promotion. Preserve stable main continuation revision 4 and reconcile #213/#215 through reviewed integration, without rewriting either passing HEAD.

## PRODUCT-CLEANUP-001 source integration checkpoint — 2026-11-30

- CLEAN-001–004 source retirement integrated through #226–229 and #233–239; historical evidence remains in Git. Final [#239](https://github.com/roronoazoroshao/FolderForge/pull/239) removes the orphan Responses screen and both legacy navigation entries; deep links redirect to Fleet. Exact HEAD `a4cea50b0a6b2c9317f98ce029e48290662e0af9`, merge `0cea9ee79c585cd81ca21e669481c9778172e53d`; both parents verified and integrated branch returned HTTP 404. [Strict CI](https://github.com/roronoazoroshao/FolderForge/actions/runs/46403042328) 7/7, [owner consent UI CI](https://github.com/roronoazoroshao/FolderForge/actions/runs/46403042302) 1/1, Chromium 28/28; author COMMENTED only, [one-time owner exception](https://github.com/roronoazoroshao/FolderForge/pull/239#issuecomment-7276857185), not independent approval.
- CLEAN-005 reconciles current documentation and ledger without rewriting historical evidence. This checkpoint records source integration only; no UA/AC/milestone promotion, independent security approval, live deployment or operational C0 closure. Preserve #118/#202/#218; SEC-VITE-001 remains a separate remediation track with registry integrity/native binding verification pending. Follow [stable continuation](../docs/continuation/CURRENT_CONTEXT.md).
