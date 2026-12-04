---
title: "Q23: Design a Distributed Job Scheduler"
order: 1323
subsection: "HLD Examples - Infrastructure and Platform Services"
tags: [hld, system-design, example, q23]
---

# Q23: Design a Distributed Job Scheduler — Comprehensive SDE2 HLD Interview Guide

## 1. Problem Overview & Interview Positioning
A distributed job scheduler runs millions of one-off or recurring/cron tasks across a distributed worker fleet with high timing accuracy (e.g., `< 1s` skew), fault tolerance against coordinator/worker crashes, and protection against duplicate execution.

In Tier-1 interviews (Google, Uber, Airbnb), Q23 tests **distributed leases, leader election & fencing tokens (split-brain protection)**, **hierarchical timing wheels / time-bucketed polling for millions of due tasks**, **at-least-once delivery vs. idempotent task execution**, and **missed-run catch-up / DAG dependency policies**.

---

## 2. Clarifying Questions to Ask First
Before designing timers, leases, and worker dispatch, clarify scheduling semantics:
1. **Job Types & Dependencies:** Are jobs one-off delayed tasks, recurring cron/interval schedules, or multi-step DAG workflows?
2. **Missed Executions & Skew:** What is target trigger skew (`< 1s`), and if a worker/scheduler was down when a job was due, should it run immediately, skip/coalesce, or backfill?
3. **Execution Guarantees:** Is at-least-once dispatch with idempotent workers acceptable (with lease/fencing protection against split-brain), and what is max job runtime?
4. **Scale:** How many total scheduled jobs exist, and how many jobs fire per second at peak?

---

## 3. Capacity Estimation & Back-of-the-Envelope Math
Suppose `100M` scheduled/recurring jobs in the system, with `10,000` jobs firing per second (`~864M` job executions/day):
- **Timer / Polling Scale:** Scanning `100M` rows every second with a naive `SELECT * FROM jobs WHERE next_run_at <= NOW()` without time-bucket partitioning or an in-memory/hierarchical timing wheel would cause heavy DB scan load. Partitioning by time buckets/shards + an **in-memory timing wheel** (backed by durable persistent state for crash recovery) handles high fire rates cleanly.
- **Worker Lease & Heartbeat Math:** If `10,000` jobs run concurrently and each sends a heartbeat every `10s`, that is `~1,000` heartbeats/sec—easily handled by a distributed lease/state store or worker coordinator.

---

## 4. API Design & Data Model

### Core APIs
- **Schedule / Register Job:** `POST /v1/jobs` (`Idempotency-Key`, `{"name": "hourly-billing-rollup", "cron": "0 * * * *", "run_at_ts": null, "payload": {...}, "timeout_sec": 120}`) $\rightarrow$ `201 Created` (`{"job_id": "job_441"}`).
- **Pause / Cancel / Trigger Now:** `POST /v1/jobs/{job_id}/pause` or `/cancel` or `/run-now`.

### Core Data Models
- **Job Definition (`jobs`):** `job_id` (`PK`), `schedule_expr` (cron or one-off timestamp), `next_run_at_ms`, `status` (`ACTIVE`, `PAUSED`, `COMPLETED`, `CANCELLED`), `missed_policy` (`RUN_LATEST`, `SKIP`, `CATCH_UP_ALL`), `payload_ref`.
- **Job Run / Execution Lease (`job_runs`):** `run_id` (`PK`), `job_id`, `scheduled_for_ms`, `state` (`QUEUED`, `RUNNING`, `SUCCEEDED`, `FAILED`, `TIMED_OUT`), `worker_id`, `lease_expires_at_ms`, `fencing_token` (monotonically increasing `uint64_t`).

---

## 5. High-Level Architecture & Real-World Engineering Examples

```text
[Client / Services] --(POST /v1/jobs)--> [Scheduler API + Durable Job Store (Sharded DB)]
                                                 |
                                                 v
                                    [Leader Coordinator Cluster (Raft/Consensus)]
                                     - Maintains Timing Wheel / Due-Bucket Scanner
                                     - Issues Fencing Token + Lease for due runs
                                                 |
                                                 v
                                       [Task Queue / Dispatch]
                                                 |
                                                 v
                                 [Worker Pool (Heartbeats + Idempotent Exec)]
                                  - Rejects stale fencing_token writes!
```

### Real-World Examples & Industry Patterns
- **Hierarchical Timing Wheel (Hashed/Hierarchical Wheel):** A circular array of time buckets (e.g., `60` seconds, `60` minutes, `24` hours) where timers advance in `O(1)` amortized time per tick—ideal for scheduling millions of future/delayed events without scanning a huge heap/table every second.
- **Fencing Tokens + Leases:** If Worker A pauses (e.g., GC pause or network stall) past its lease expiration, the scheduler may reassign the run to Worker B with a higher `fencing_token` (`token = 42` vs. old `token = 41`). Any state commit or downstream side effect checks `fencing_token >= current_token`, preventing a "zombie" Worker A from clobbering Worker B's work.

---

## 6. How to Answer Theoretically in an Interview (Model Script)
1. **Separate Job Storage, Due-Triggering & Worker Execution:** *"I'll persist job definitions and run states in a sharded database, use a leader-elected coordinator cluster with a timing wheel / time-bucketed index to trigger due runs, and dispatch to stateless workers."*
2. **Prevent Duplicate / Stale Execution:** *"Workers acquire time-bounded leases with a monotonically increasing fencing token; if a worker stalls and loses its lease, a replacement gets a higher token and stale tokens are rejected."*
3. **Plan for Coordinator Crash & Missed Runs:** *"If the leader coordinator crashes, a standby elected via consensus (Raft/Paxos) resumes reading uncompleted/due runs from durable storage, guided by each job's missed-run policy."*

---

## 7. Deep-Dive Follow-Up Topics & Detailed Explanations

### Follow-Up 1: How do you prevent two worker nodes from executing the exact same scheduled job simultaneously?
Combine **atomic state/lease acquisition** with **fencing tokens**:
- When a job run becomes due, transition its run state atomically (e.g., `WHERE run_id = :id AND status IN ('QUEUED', 'TIMED_OUT') AND lease_expires_at <= :now`) and assign a new `worker_id`, `lease_expires_at`, and monotonically increasing `fencing_token`.
- Downstream state updates include `WHERE run_id = :id AND fencing_token = :token` so even if an old worker wakes up late after its lease expired, its write is rejected.

### Follow-Up 2: How do you handle a scheduler coordinator node crashing right before triggering 10,000 tasks?
Keep **authoritative due/pending run state in durable storage** (not solely in volatile RAM of one coordinator), and use **leader election / consensus (Raft/Paxos)** with standby coordinators. When a new leader takes over, it reloads upcoming timers/buckets from the durable store and scans for any `QUEUED` or expired-lease `RUNNING` runs so no due batch is permanently lost.

### Follow-Up 3: How do you handle cron jobs when a system outage causes missed runs?
Configure a per-job **missed-execution policy**:
- **`SKIP`:** Drop missed intervals and schedule only the next future occurrence (common for high-frequency health/metrics jobs).
- **`RUN_LATEST` / coalesce:** Run once immediately to catch up without spawning `100` backlogged runs at once.
- **`CATCH_UP_ALL`:** Enqueue each missed interval sequentially/bounded (used when every historical interval must be processed, e.g., billing/settlement).

<!-- HLD_CODE_TAB -->

# Q23: C++17 LLD Implementation & Interview Follow-Ups — Distributed Job Scheduler

## 1. LLD Design Overview
This C++17 implementation models a core **Distributed Job Scheduler with Fencing Tokens, Lease Expiry & Crash Failover Recovery** with:
- **Job Registration & Due-Run Triggering** (`registerJob`, `pollDueRuns`) creating `JobRun` records with monotonic `fencingToken`s and `leaseExpiresAtSec`.
- **Fenced Completion & Lease Reclaim** (`completeRun`, `reclaimExpiredLeases`) rejecting stale fencing tokens and re-queuing timed-out runs to a new worker with a higher token.
- **Coordinator Failover Recovery** (`recoverOnCoordinatorFailover`) reconstructing uncompleted runs from durable state.

---

## 2. Complete C++17 Code (`distributed_job_scheduler_lld.cpp`)

```cpp
#include <cstdint>
#include <iostream>
#include <mutex>
#include <optional>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

enum class RunState { QUEUED, RUNNING, SUCCEEDED };

struct ScheduledJob {
    string jobId;
    long long nextRunAtSec;
    long long repeatIntervalSec; // 0 = one-off, >0 = recurring interval
    long long leaseDurationSec;
    bool active = true;
};

struct JobRun {
    string runId;
    string jobId;
    long long scheduledForSec;
    RunState state = RunState::QUEUED;
    string workerId;
    long long leaseExpiresAtSec = 0;
    uint64_t fencingToken = 0;
};

class DistributedJobScheduler {
private:
    mutable mutex mtx;
    uint64_t runSeq = 8000;
    uint64_t globalFenceCounter = 0;

    unordered_map<string, ScheduledJob> jobs;
    unordered_map<string, JobRun> runs;

public:
    void registerJob(const string& jobId, long long firstRunAtSec,
                     long long repeatIntervalSec = 0, long long leaseDurationSec = 30) {
        lock_guard<mutex> lk(mtx);
        jobs[jobId] = ScheduledJob{jobId, firstRunAtSec, repeatIntervalSec, leaseDurationSec, true};
    }

    // Creates due runs for active jobs whose nextRunAtSec <= nowSec
    vector<string> triggerDueJobs(long long nowSec) {
        lock_guard<mutex> lk(mtx);
        vector<string> createdRunIds;
        for (auto& [jid, job] : jobs) {
            if (!job.active) continue;
            while (job.nextRunAtSec <= nowSec) {
                string rid = "run_" + to_string(++runSeq);
                runs[rid] = JobRun{rid, jid, job.nextRunAtSec, RunState::QUEUED, "", 0, 0};
                createdRunIds.push_back(rid);

                if (job.repeatIntervalSec > 0) {
                    job.nextRunAtSec += job.repeatIntervalSec;
                } else {
                    job.active = false;
                    break;
                }
            }
        }
        return createdRunIds;
    }

    // Reclaims expired leases and assigns a higher fencing token to the next worker
    optional<JobRun> claimRun(const string& runId, const string& workerId, long long nowSec) {
        lock_guard<mutex> lk(mtx);
        auto it = runs.find(runId);
        if (it == runs.end()) return nullopt;
        JobRun& r = it->second;
        if (r.state == RunState::SUCCEEDED) return nullopt;

        bool canClaim = (r.state == RunState::QUEUED) ||
                        (r.state == RunState::RUNNING && nowSec >= r.leaseExpiresAtSec);
        if (!canClaim) return nullopt;

        long long leaseSec = jobs.count(r.jobId) ? jobs.at(r.jobId).leaseDurationSec : 30;
        r.state = RunState::RUNNING;
        r.workerId = workerId;
        r.leaseExpiresAtSec = nowSec + leaseSec;
        r.fencingToken = ++globalFenceCounter;
        return r;
    }

    // Rejects completion if fencingToken is stale (e.g., lease expired and reassigned)
    bool completeRun(const string& runId, const string& workerId, uint64_t token, long long nowSec) {
        lock_guard<mutex> lk(mtx);
        auto it = runs.find(runId);
        if (it == runs.end()) return false;
        JobRun& r = it->second;
        if (r.state != RunState::RUNNING) return false;
        if (r.fencingToken != token || r.workerId != workerId) {
            return false; // Stale fencing token rejected!
        }
        if (nowSec > r.leaseExpiresAtSec) {
            return false; // Lease already expired
        }
        r.state = RunState::SUCCEEDED;
        return true;
    }

    // Simulates a new leader coordinator taking over after a crash and scanning unfinished runs
    vector<string> recoverUnfinishedRuns() const {
        lock_guard<mutex> lk(mtx);
        vector<string> pending;
        for (const auto& [rid, r] : runs) {
            if (r.state != RunState::SUCCEEDED) {
                pending.push_back(rid);
            }
        }
        return pending;
    }

    optional<JobRun> getRun(const string& runId) const {
        lock_guard<mutex> lk(mtx);
        auto it = runs.find(runId);
        if (it == runs.end()) return nullopt;
        return it->second;
    }
};

int main() {
    DistributedJobScheduler sched;
    sched.registerJob("hourly_settlement", /*firstRunAtSec=*/100, /*repeatIntervalSec=*/3600, /*lease=*/20);

    auto due = sched.triggerDueJobs(105);
    string rid = due.front();

    // Worker A claims run -> gets token #1, lease expires at 105 + 20 = 125
    auto claimA = sched.claimRun(rid, "worker_A", 105);
    cout << "Worker A claimed " << rid << " token=" << claimA->fencingToken << "\n";

    // Worker A stalls past t=125; at t=130 Worker B reclaims -> gets token #2
    auto claimB = sched.claimRun(rid, "worker_B", 130);
    cout << "Worker B reclaimed " << rid << " token=" << claimB->fencingToken << "\n";

    // Late Worker A tries to complete with old token #1 -> rejected!
    bool staleOk = sched.completeRun(rid, "worker_A", claimA->fencingToken, 131);
    // Worker B completes with new token #2 -> succeeds!
    bool freshOk = sched.completeRun(rid, "worker_B", claimB->fencingToken, 132);

    cout << "Stale Worker A complete=" << staleOk << " | Fresh Worker B complete=" << freshOk
         << " | Unfinished after recovery=" << sched.recoverUnfinishedRuns().size() << "\n";
    return 0;
}
```

---

## 3. Compile & Run
```bash
g++ -std=c++17 -pthread distributed_job_scheduler_lld.cpp -o distributed_job_scheduler_lld
./distributed_job_scheduler_lld
```

---

## 4. Code Walkthrough & Follow-Up Questions

### Code Walkthrough
- **Monotonic Fencing Token (`++globalFenceCounter`):** Every lease acquisition or reclaim increments `fencingToken`, so `completeRun` can detect and reject an older worker whose lease expired.
- **`recoverUnfinishedRuns`:** Models a standby coordinator taking over after a leader crash by inspecting all non-`SUCCEEDED` runs (`QUEUED` or expired-lease `RUNNING`).

### Implementation-Focused Follow-Ups
1. **Why is checking `r.fencingToken != token` essential even if `worker_A` didn't know its lease expired?**
   - A GC pause or network delay can cause `worker_A` to think it still owns the job while `worker_B` is already running with `token = 2`; fencing tokens prevent `worker_A` from finalizing stale state.
2. **In `triggerDueJobs`, what happens if `repeatIntervalSec > 0` and the scheduler was down for 3 hours (`10,800s`)?**
   - A `while (job.nextRunAtSec <= nowSec)` loop enqueues every missed interval; in production, enforce a catch-up cap or `SKIP`/`RUN_LATEST` policy when clock lag is large so one stalled job doesn't flood the queue.
3. **Why use a `uint64_t` monotonic counter for `fencingToken` rather than a random UUID?**
   - Monotonic ordering makes it trivial to compare token freshness (`token >= latest_fencing_token`) across distributed storage/state checks.
