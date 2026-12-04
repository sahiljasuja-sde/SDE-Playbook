---
title: "Q40: Design a Highly Available Service with Disaster Recovery (DR)"
order: 1340
subsection: "HLD Examples - Global Systems and Resilience"
tags: [hld, system-design, example, q40]
---

# Q40: Design a Highly Available Service with Disaster Recovery (DR) — Comprehensive SDE2 HLD Interview Guide

## 1. Problem Overview & Interview Positioning
A disaster recovery (DR) architecture ensures a critical service—such as a mission-critical banking/transaction system—can survive catastrophic regional/AZ outages or severe corruptions within explicit **RPO (Recovery Point Objective — max tolerable data loss)** and **RTO (Recovery Time Objective — max tolerable downtime to restore service)** targets, while preventing **split-brain** and **validating readiness continuously via chaos/failover drills**.

In Tier-1 interviews (Netflix, Amazon), Q40 tests **RPO vs. RTO & synchronous vs. asynchronous replication trade-offs**, **split-brain prevention (quorum/witness & fencing)**, **automated vs. controlled failover orchestration & backup/restore validation**, and **chaos engineering / game-day drills to prove DR actually works**.

---

## 2. Clarifying Questions to Ask First
Before designing replication, failover controllers, and chaos drills, clarify DR targets and constraints:
1. **RPO & RTO Targets:** What are exact RPO and RTO budgets (e.g., `RPO < 1s` and `RTO < 30s` for a banking/core service during a full primary cloud region failure)?
2. **Replication & Consistency:** Can critical writes tolerate synchronous cross-AZ/cross-region replication latency for near-zero RPO, or use async replication with bounded lag?
3. **Split-Brain Prevention:** How do we guarantee both old-primary and secondary DR regions do not accept conflicting writes concurrently during network partitions?
4. **Testing & Backup Verification:** How do we test failover and verify backup restorability without risking live customer data?

---

## 3. Capacity Estimation & Back-of-the-Envelope Math
Suppose a banking/core service has `10,000` peak TPS (`~5 KB` average transactional state payload = `50 MB/sec` write stream) with strict targets **`RPO < 1s`** and **`RTO < 30s`**:
- **RPO `< 1s` Implication:** Async replication with `5–10s` lag can lose up to `5–10s` (`250–500 MB` / `50k–100k` transactions) of recent writes if the primary region vanishes—violating `RPO < 1s`. Achieving `RPO < 1s` across regions requires **synchronous/semi-synchronous quorum replication** (or low-lag consensus replication with bounded commit lag), at the cost of higher cross-region commit latency.
- **RTO `< 30s` Implication:** Cold backups restored from object storage (`hours`) cannot meet a `30s` RTO; achieving `RTO < 30s` requires **warm/hot standby capacity** already provisioned and kept continuously in sync, plus automated health detection, quorum fencing, and fast DNS/traffic cutover (`< 15–30s`).

---

## 4. API Design & Data Model

### DR Control, Failover & Chaos Drill Models
- **Failover State / Lease Record (Witness / Consensus Store):** `cluster_id`, `active_region`, `epoch_term` (monotonically increasing failover epoch), `fenced_regions[]`, `last_heartbeat_ms`.
- **Backup & Restore Verification Record:** `backup_id`, `region`, `snapshot_ts`, `checksum`, `last_restore_test_ts`, `restore_verified` (`bool`).

---

## 5. High-Level Architecture & Real-World Engineering Examples

```text
[Primary Region (Active)] ===(Low-Lag / Quorum Replication)===> [DR Region (Hot/Warm Standby)]
           |                                                            |
           +-----------------------+------------------------------------+
                                   v
                   [3rd-Region Quorum Witness / Consensus]
                    - Prevents split-brain during partition
                    - Increments failover epoch & fences old primary
                                   ^
                 [Automated Failover Controller + Chaos Drills]
```

### Real-World Examples & Industry Patterns
- **Quorum Witness + Fencing Against Split-Brain:** If a network partition isolates the Primary Region from the DR Region, both sides might suspect the other is dead. A **quorum consensus / witness in a third independent failure domain** (plus active network/route fencing of the old primary) ensures only the side with quorum advances the failover epoch and becomes active—preventing split-brain writes.
- **Chaos Engineering & Failover Drills:** DR plans that are never tested often fail during real emergencies (due to stale runbooks, DNS TTLs, undersized standby pools, or broken permissions); running scheduled game-days and controlled fault/failover drills validates RPO/RTO under real conditions.

---

## 6. How to Answer Theoretically in an Interview (Model Script)
1. **Align Architecture to RPO & RTO:** *"To hit `RPO < 1s` and `RTO < 30s`, I'll use a hot standby DR region with low-lag/quorum replication and pre-warmed capacity rather than slow cold backup restores."*
2. **Eliminate Split-Brain via Quorum & Fencing:** *"Failover decisions require a consensus/witness quorum and increment a failover epoch while fencing the old primary so two active writers never diverge."*
3. **Prove Readiness with Chaos Drills & Verified Backups:** *"I'll run regular failover/chaos drills to measure real RTO/RPO and continuously test backup restores so recovery is proven, not assumed."*

---

## 7. Deep-Dive Follow-Up Topics & Detailed Explanations

### Follow-Up 1: How do you prevent split-brain syndrome where both Primary and Secondary DR regions think they are active?
Use **quorum-based consensus (e.g., odd-numbered replicas or a witness in a 3rd region)** to elect/promote the new active region under a **monotonically increasing epoch/term**, and **fence** the old primary (revoking its write leases/VIPs/network routes) so even if the old primary is still alive on its side of a partition, it cannot accept conflicting writes.

### Follow-Up 2: How do you validate that a DR system actually works before a real outage happens?
Run **automated chaos engineering / failover drills** (including periodic regional/AZ failover game-days and automated restore verification of snapshots into isolated environments) and measure actual observed `RTO` and `RPO` against SLAs, fixing gaps before an unplanned incident occurs.

### Follow-Up 3: Why is `RPO < 1s` often a trade-off against write latency in multi-region systems?
Guaranteeing `RPO < 1s` across distant regions means commits generally cannot acknowledge until state is durably replicated across regions (adding cross-region RTT to the write path), whereas asynchronous replication keeps local writes fast at the expense of potential lag (`RPO > 0`) during a sudden primary failure.

<!-- HLD_CODE_TAB -->

# Q40: C++17 LLD Implementation & Interview Follow-Ups — Disaster Recovery Architecture

## 1. LLD Design Overview
This C++17 implementation models a core **DR Failover Controller with Quorum Witness Split-Brain Guard, Failover Epoch Fencing, Replication Lag (RPO) Tracker & Chaos Drill Runner** with:
- **Quorum Failover & Epoch Fencing (`triggerFailover`)** requiring quorum witness votes, incrementing `failoverEpoch`, fencing the old primary, and promoting the DR region.
- **RPO Lag Check & Chaos Drill Simulator (`recordReplicationHeartbeat`, `runChaosFailoverDrill`)** verifying whether current replication lag satisfies `targetRpoSec` and measuring simulated failover `RTO`.

---

## 2. Complete C++17 Code (`disaster_recovery_dr_lld.cpp`)

```cpp
#include <algorithm>
#include <cstdint>
#include <iostream>
#include <mutex>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

using namespace std;

struct RegionNodeState {
    string regionId;
    bool activePrimary = false;
    bool fenced = false;
    uint64_t lastReplicatedSeq = 0;
    long long lastHeartbeatSec = 0;
};

struct DrillReport {
    bool splitBrainPrevented;
    uint64_t newEpoch;
    string newActiveRegion;
    long long observedRpoSec;
    long long observedRtoSec;
    bool meetsSla;
};

class DisasterRecoveryController {
private:
    mutable mutex mtx;
    uint64_t failoverEpoch = 1;
    uint64_t primaryWriteSeq = 0;
    string activeRegion;
    unordered_map<string, RegionNodeState> regions;
    unordered_set<string> fencedRegions;

public:
    DisasterRecoveryController(const string& primaryId, const string& drId) {
        activeRegion = primaryId;
        regions[primaryId] = RegionNodeState{primaryId, true, false, 0, 0};
        regions[drId] = RegionNodeState{drId, false, false, 0, 0};
    }

    // Primary commits a write; returns false if this region has been fenced
    bool writeToRegion(const string& regionId, uint64_t nowSec) {
        lock_guard<mutex> lk(mtx);
        if (fencedRegions.count(regionId) || regionId != activeRegion) {
            return false; // Fenced or non-active region cannot accept primary writes
        }
        ++primaryWriteSeq;
        regions[regionId].lastReplicatedSeq = primaryWriteSeq;
        regions[regionId].lastHeartbeatSec = nowSec;
        return true;
    }

    // Replicates up to replicatedSeq to target region
    void syncReplica(const string& targetRegion, uint64_t replicatedSeq, long long nowSec) {
        lock_guard<mutex> lk(mtx);
        if (!regions.count(targetRegion)) return;
        regions[targetRegion].lastReplicatedSeq = min(primaryWriteSeq, replicatedSeq);
        regions[targetRegion].lastHeartbeatSec = nowSec;
    }

    // Quorum failover: requires majority witness votes (e.g., 2 of 3 witnesses agree primary is down)
    // Increments failoverEpoch and fences old primary to prevent split-brain.
    bool failoverWithQuorum(const string& oldPrimaryId,
                            const string& newDrRegionId,
                            const vector<bool>& witnessVotesForFailover,
                            long long nowSec) {
        lock_guard<mutex> lk(mtx);
        if (witnessVotesForFailover.empty() || !regions.count(newDrRegionId)) {
            return false;
        }
        int yesVotes = 0;
        for (bool v : witnessVotesForFailover) {
            if (v) ++yesVotes;
        }
        bool hasQuorum = (yesVotes * 2) > static_cast<int>(witnessVotesForFailover.size());
        if (!hasQuorum) {
            return false; // No quorum -> refuse failover to avoid split-brain
        }

        ++failoverEpoch;
        if (regions.count(oldPrimaryId)) {
            regions[oldPrimaryId].activePrimary = false;
            regions[oldPrimaryId].fenced = true;
            fencedRegions.insert(oldPrimaryId);
        }

        regions[newDrRegionId].fenced = false;
        fencedRegions.erase(newDrRegionId);
        regions[newDrRegionId].activePrimary = true;
        regions[newDrRegionId].lastHeartbeatSec = nowSec;
        activeRegion = newDrRegionId;
        return true;
    }

    // Runs a chaos failover drill and checks observed RPO & RTO against SLA
    DrillReport runChaosFailoverDrill(const string& primaryId,
                                     const string& drId,
                                     const vector<bool>& witnessVotes,
                                     long long drillStartSec,
                                     long long detectionAndQuorumSec,
                                     long long trafficCutoverSec,
                                     long long maxRpoSec,
                                     long long maxRtoSec) {
        long long rpoLagSec = 0;
        {
            lock_guard<mutex> lk(mtx);
            uint64_t pSeq = regions.count(primaryId) ? regions.at(primaryId).lastReplicatedSeq : 0;
            uint64_t dSeq = regions.count(drId) ? regions.at(drId).lastReplicatedSeq : 0;
            uint64_t behindSeq = (pSeq > dSeq) ? (pSeq - dSeq) : 0;
            // Approximate lag in seconds (~100 writes/sec baseline in drill)
            rpoLagSec = static_cast<long long>(behindSeq / 100ULL);
        }

        bool ok = failoverWithQuorum(primaryId, drId, witnessVotes, drillStartSec + detectionAndQuorumSec);
        long long observedRto = detectionAndQuorumSec + trafficCutoverSec;

        lock_guard<mutex> lk(mtx);
        bool meets = ok && (rpoLagSec <= maxRpoSec) && (observedRto <= maxRtoSec);
        return DrillReport{
            /*splitBrainPrevented=*/ok,
            failoverEpoch,
            activeRegion,
            rpoLagSec,
            observedRto,
            meets
        };
    }

    string getActiveRegion() const {
        lock_guard<mutex> lk(mtx);
        return activeRegion;
    }

    uint64_t getEpoch() const {
        lock_guard<mutex> lk(mtx);
        return failoverEpoch;
    }
};

int main() {
    DisasterRecoveryController dr("us-east-1", "us-west-2");

    // Simulate 50 writes on primary; DR has replicated 48 of them (tiny lag)
    for (int i = 0; i < 50; ++i) {
        dr.writeToRegion("us-east-1", 1000 + i);
    }
    dr.syncReplica("us-west-2", 48, 1050);

    // Chaos drill: 2 of 3 witnesses vote failover, 8s detection + 6s cutover = 14s RTO (< 30s)
    auto report = dr.runChaosFailoverDrill(
        "us-east-1", "us-west-2",
        /*witnessVotes=*/{true, true, false},
        /*drillStartSec=*/1050,
        /*detectionAndQuorumSec=*/8,
        /*trafficCutoverSec=*/6,
        /*maxRpoSec=*/1,
        /*maxRtoSec=*/30);

    cout << "Drill activeRegion=" << report.newActiveRegion
         << " epoch=" << report.newEpoch
         << " RPO=" << report.observedRpoSec << "s"
         << " RTO=" << report.observedRtoSec << "s"
         << " meetsSLA=" << report.meetsSla << "\n";

    // Old primary us-east-1 is fenced -> subsequent writes to us-east-1 are rejected!
    bool fencedWriteOk = dr.writeToRegion("us-east-1", 1065);
    cout << "Write attempt to fenced old primary us-east-1 -> "
         << (fencedWriteOk ? "ALLOWED (BAD)" : "REJECTED (FENCED)") << "\n";
    return 0;
}
```

---

## 3. Compile & Run
```bash
g++ -std=c++17 -pthread disaster_recovery_dr_lld.cpp -o disaster_recovery_dr_lld
./disaster_recovery_dr_lld
```

---

## 4. Code Walkthrough & Follow-Up Questions

### Code Walkthrough
- **Quorum Witness Check + Fencing (`failoverWithQuorum`):** Requires majority witness agreement (`yesVotes * 2 > size`), increments `failoverEpoch`, and adds `oldPrimaryId` to `fencedRegions` so stale primary writes fail (`writeToRegion` returns `false`).
- **`runChaosFailoverDrill`:** Evaluates simulated `RPO` and `RTO` against `maxRpoSec` and `maxRtoSec` SLAs during a controlled drill.

### Implementation-Focused Follow-Ups
1. **Why require a majority of witness votes (`yesVotes * 2 > size`) before failing over?**
   - If a single witness is isolated by a network glitch while the primary is healthy, requiring majority quorum prevents unnecessary or conflicting failovers.
2. **Why fence `oldPrimaryId` even after `activeRegion` switches to `newDrRegionId`?**
   - If the old primary isn't dead—just temporarily partitioned or slow to see the failover—fencing stops it from accepting conflicting writes that would cause split-brain data divergence.
3. **Why measure `observedRpoSec` and `observedRtoSec` during drills against explicit thresholds?**
   - A DR design only meets reliability goals if actual detection, quorum, cutover, and replication lag stay inside target budgets under realistic load.
