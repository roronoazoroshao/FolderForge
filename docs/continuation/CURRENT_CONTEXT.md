# FolderForge — Rolling Session Context

**CONTEXT_ID:** `FF-RECURSIVE-01/STATE`
**CHECKED:** 2026-12-02 Asia/Ho_Chi_Minh
**GOAL:** Main-only closeout; secure default Dashboard owner access and confirmed Fleet bulk deletion
**STATUS:** PARTIAL — security merged; other PR integrations pending fresh CI
**MASTER:** [MASTER_PROMPT.md](MASTER_PROMPT.md)

## Observed checkpoint

- [#247](https://github.com/roronoazoroshao/FolderForge/pull/247) exact head `b4f8e8fdae3d56cf12039c8962f03a15e656509c` merged into main `36dad1b032ea104c670a67843eb3f9580e850847`. [CI](https://github.com/roronoazoroshao/FolderForge/actions/runs/46819955090) 7/7; root production/full and fixture audits zero; 5/5 real fixture probes on each of Ubuntu, macOS and Windows. In-session independent security re-review found no source-integration blocker; no non-author GitHub approval submitted. Owner expressly authorized merge under new CORE RULES; GitHub has no classic protection or ruleset requiring approval. Remote #247 branch automatically deleted and ancestry verified.
- Owner supplied replacement [CORE RULES](../../AGENTS.md), persisted through [#250](https://github.com/roronoazoroshao/FolderForge/pull/250). Main-only completion remains mandatory; this branch incorporates actual main so old dependency CI failures are not carried forward.
- [#252](https://github.com/roronoazoroshao/FolderForge/pull/252) previous exact head `bb0f3fc03880cabb6838cb77ee25368321d09b80`: local focused 56/56, build/lint/docs/architecture PASS; [Chromium owner](https://github.com/roronoazoroshao/FolderForge/actions/runs/46825488098) and [SSH handoff](https://github.com/roronoazoroshao/FolderForge/actions/runs/46825488053) green. [CI](https://github.com/roronoazoroshao/FolderForge/actions/runs/46825488089) 4/7; Node22 mac/windows fixture audit, Ubuntu coverage rerun transient process-group termination assertion. Must reconcile against #247 and retest instead of suppressing checks.
- Remote inventory observed: main, docs/main-only-branch-policy, fix/dashboard-owner-default. Four retired refs #245/#246/#248/#251 retain exact historical PR heads. No live host mutation.

## Deferred risk register

- **High, operational C0:** #118 noncooperating writer fencing, crash/restart and off-host recovery; #202 historical review provenance; #218 archived evidence. Source integration is not deployment certification. Mitigation: scoped source fixtures and fail-closed controls; follow up independently before production attestation.
- **Medium, bulk deletion:** historical Cloudflare/OpenAI exposure without teardown proof is retained, not silently deleted. Process leader/port checks are not whole-tree proof; crash between record removal and credential unlink can leave orphan managed credentials. Mitigate through audited refusal, reconciliation/cleanup follow-up; no project source deletion. #252 fresh review and CI required.

## Next

Finish fresh CI for #250 and #252, review, merge and verify actual main-only inventory and task worktree cleanup. Do not call DONE for pending CI or unmerged refs.
