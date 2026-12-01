# FolderForge — Rolling Session Context

**CONTEXT_ID:** `FF-RECURSIVE-01/STATE`  
**CHECKED:** 2026-12-01 Asia/Ho_Chi_Minh  
**GOAL:** FE-OWNER-002 Linux owner IPC crash recovery  
**STATUS:** BLOCKED pending final-head CI and independent security review; operational C0 HOLD  
**MASTER:** [MASTER_PROMPT.md](MASTER_PROMPT.md)

## Verified checkpoint
- Main `ac305e89e744edec57767405c40cd5775a1e5483` (#241). CLEAN-001–005 integrated. #118/#202 OPEN, #218 closed unmerged; retain evidence. Prior scoped exceptions never transfer.
- Live read-only inspection: Dashboard PID 1242986 on 17332, both owner sockets mode 0600 UID 1000, ECONNREFUSED and no /proc/net/unix listeners; control log SSH_OPERATOR_IPC_ALREADY_BOUND. Three Fleet grants approved. FolderForge and LoopForge ports 7411/7412 are children of running tunnel supervisors, not independent local Fleet processes. No live IPC/state/process mutation.
- FE-OWNER-001 [#245](https://github.com/roronoazoroshao/FolderForge/pull/245) `28544822225b399a38cee461990d45597cd05e62`: preset-independent danger/trusted-host quickstart; full tests 1565 pass/50 skip, 15/15 integration; CI blocked by dependency audit and Fleet visual changes. [Diagnostic](https://github.com/roronoazoroshao/FolderForge/actions/runs/46593792600) evidence job 142457808273, artifact 15461265211. Keep diagnostic out of main.
- FE-OWNER-002 RED `13f80c8d434d7de443caf45b9fb0915e9bcdad2c`: actual disposable child SIGKILL followed by broker startup fails SSH_OPERATOR_IPC_ALREADY_BOUND. GREEN local 29/29 across IPC runtime/helper, dashboard SSH and one-click Fleet; typecheck and lint pass. Linux lifetime flock prevents competing bind/reclaim; recover only owner-private socket after ECONNREFUSED and same inode. Reject live legacy listeners, regular files and symlinks. Linux requires util-linux flock, macOS keeps fail-closed behavior. No live deployment or independent approval claim.

## Next actions
1. Verify FE-OWNER-002 exact final-head CI and independent security review; resolve audit blockers without waiver. Recover #242/#243 closed unmerged exact commits, reconcile cross-spawn GHSA-ghv9-86vm-4v8m (root/fixture), glob GHSA-qxr8-q827-836c (fixture), frontend Vite and React Router advisories; preserve Playwright pin/comparator. Isolated lock regeneration and audits; no diagnostic merge.
2. Reconcile #245 after main integration: preserve selected preset when enabling existing Fleet, improve owner setup guidance, review actual Chromium PNGs and update baselines within authorized scope. Verify real OS/SSH browser pairing and live tool/runtime behavior before claiming one-click complete. No automatic anonymous authorization; retain revocation, path/grant, CSRF, credentials and OS permission limits.
3. Deployment needs explicit safe maintenance sequencing; do not stop active MCP/tunnel supervisors or touch live operator registry. UA-002 conditional on C0; no ARB/EBRA expansion.

**Precedence:** [AGENTS.md](../../AGENTS.md), [Goal Map](../strategy/UNIVERSAL_AGENT_GOALMAP_2026-11-15.md), [Roadmap](../strategy/UNIVERSAL_AGENT_ROADMAP_2026-11-15.md), [Task Ledger](../../tasks/universal-agent-todo.md), [UA-002 Handoff](../handoffs/NEXT_SESSION.md).
