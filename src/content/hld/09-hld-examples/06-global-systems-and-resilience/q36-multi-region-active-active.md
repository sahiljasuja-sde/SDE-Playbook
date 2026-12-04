---
title: "Q36: Design a Multi-Region Active-Active Service"
order: 1336
subsection: "HLD Examples - Global Systems and Resilience"
tags: [hld, system-design, example, q36]
---

# Q36: Design a Multi-Region Active-Active Service — Comprehensive SDE2 HLD Interview Guide

## 1. Problem Overview & Interview Positioning
A multi-region active-active service runs live read/write workloads simultaneously across multiple geographic regions (e.g., `US-East`, `EU-West`, `AP-East`), serving local users with low latency while replicating state asynchronously across regions and surviving full regional/datacenter outages with zero or minimal downtime.

In Tier-1 interviews (Netflix, Amazon, Google), Q36 tests **asynchronous cross-region replication & concurrent write conflict resolution (CRDTs vs. Last-Write-Wins with Hybrid Logical Clocks)**, **read-your-own-writes & session affinity / sticky region routing when replication lags**, **data residency / GDPR sovereignty boundaries**, and **regional traffic shifting & blast-radius isolation**.

---

## 2. Clarifying Questions to Ask First
Before designing cross-region replication and conflict resolution, clarify consistency and data boundaries:
1. **Write & Conflict Semantics:** Can any region accept writes for any user/key concurrently, and how should concurrent writes to the same item be resolved (`CRDTs`, `LWW + HLC`, or per-entity home-region routing)?
2. **Read Consistency & Mobility:** If a user writes in Region A and reads—or travels to Region B—before async replication finishes, what consistency guarantee is expected?
3. **Data Sovereignty:** Must certain users' data stay pinned inside a specific region/jurisdiction (e.g., EU data in `EU-West`)?
4. **Failover & RTO/RPO:** What is acceptable replication lag (`RPO`) and regional evacuation/failover time (`RTO`) during a full region outage?

---

## 3. Capacity Estimation & Back-of-the-Envelope Math
Suppose a global active-active service spans `3` regions (`US-East`, `EU-West`, `AP-East`) with `300,000` total QPS (`100,000` QPS/region, `20%` writes = `20,000` writes/sec per region):
- **Cross-Region Replication Bandwidth:** If each write produces a `~2 KB` state delta replicated asynchronously to the other `2` regions, outbound replication from each region is `20,000 * 2 KB * 2` $\approx 80\text{ MB/sec}$ (`~6.9 TB/day` per region)—easily handled by dedicated inter-region links when batched and compressed, provided queues absorb transient WAN spikes.
- **Speed-of-Light Latency Floor:** Fiber round-trip time across continents (`US-East` to `EU-West` or `AP-East`) is often `~70–200+ ms`. Waiting synchronously for cross-region quorum on every write adds high write latency, whereas **local regional writes + async cross-region replication** keep local p99 latency fast while trading immediate cross-region strong consistency.

---

## 4. API Design & Data Model

### Global Routing & State Replication Models
- **Client / Edge Entry:** Routes to nearest healthy region (or pinned home/session region) via Anycast/Geo-DNS + edge proxy.
- **Replicated Record Metadata:** `entity_id`, `payload`, `hlc_ts` (Hybrid Logical Clock timestamp + `region_id` tie-breaker) or **CRDT state** (e.g., PN-counter, Last-Writer-Wins register, OR-Set).
- **Replication Log / Change Stream:** Monotonic per-region outbox/change stream shipping `(entity_id, version/hlc, mutation, origin_region)` to peer regions idempotently.

---

## 5. High-Level Architecture & Real-World Engineering Examples

```text
[Global Edge / Geo-DNS + Anycast]
       |
       +---> [Region A: US-East]  <====(Async Change Stream / Replicator)====> [Region B: EU-West]
       |      - Local stateless tier                                              - Local stateless tier
       |      - Regional DB / KV                                                - Regional DB / KV
       |      - Outbox / Change Log                                             - Outbox / Change Log
       |                                                                               ^
       +---> [Region C: AP-East]  <====(Async Change Stream / Replicator)============+
```

### Real-World Examples & Industry Patterns
- **CRDTs vs. LWW with Hybrid Logical Clocks (HLC):** When two regions update different counters or set/map elements concurrently, **CRDTs (Conflict-Free Replicated Data Types)** merge deterministically and commutatively without losing updates; for single-value overwrites, **LWW with HLC** combines physical time with logical counters so causal order is preserved even with minor clock skew.
- **Read-Your-Own-Writes via Sticky Region / Session Routing:** Pinning a user's active session or recent-write window to their write region (until replication catches up) prevents a user from writing in `US-East` and immediately hitting a lagging `EU-West` replica that hasn't seen the write yet.

---

## 6. How to Answer Theoretically in an Interview (Model Script)
1. **Keep Each Region Self-Contained for Local Latency & Isolation:** *"Each region runs an independent stateless compute tier and regional data store with async cross-region replication so cross-ocean RTT doesn't bottleneck every write and one region's fault doesn't take down peers."*
2. **Handle Concurrent Writes & Stale Reads Explicitly:** *"I'll use CRDTs or HLC-based LWW for conflict resolution, and preserve read-your-own-writes via session/region stickiness or write tokens."*
3. **Enforce Sovereignty & Clean Failover:** *"I'll pin regulated data to approved regions and use health-checked traffic shifting to drain/evacuate a failing region smoothly."*

---

## 7. Deep-Dive Follow-Up Topics & Detailed Explanations

### Follow-Up 1: How do you resolve conflicting concurrent writes to the same record in two regions simultaneously?
- **CRDTs:** Ideal for commutative/associative state (like counters, sets, or collaborative state) where merging in any order converges to the exact same state.
- **Last-Write-Wins (LWW) with HLC:** Compares `(hlc_timestamp, origin_region_id)` deterministically so all regions converge to the same winner, though LWW can drop a concurrent write—so pair it with CRDTs or domain merge rules when lost updates matter.

### Follow-Up 2: How do you prevent cross-region replication lag from exposing stale reads to a user?
Use **sticky / home-region routing** during a session or short post-write window so the user reads from the region that accepted their write, or pass a write/version cursor so a replica behind that version can wait briefly or route to a caught-up replica.

### Follow-Up 3: How do you handle GDPR / data residency rules in a global active-active architecture?
Partition/pin data by user/tenant jurisdiction so EU user records are stored and replicated only within approved EU regions, routing EU traffic to EU endpoints rather than replicating personal data globally by default.

<!-- HLD_CODE_TAB -->

# Q36: C++17 LLD Implementation & Interview Follow-Ups — Multi-Region Active-Active Service

## 1. LLD Design Overview
This C++17 implementation models a core **Multi-Region Active-Active Store with Hybrid Logical Clocks (HLC), PN-Counter CRDTs, Async Cross-Region Replication & Sticky Session Routing** with:
- **Hybrid Logical Clock (`HlcClock`)** generating monotonic causal timestamps across local events and remote replicated updates.
- **LWW Register + PN-Counter CRDT Replication (`ActiveActiveRegion`)** converging asynchronously across regions while supporting per-user sticky region routing.

---

## 2. Complete C++17 Code (`multi_region_active_active_lld.cpp`)

```cpp
#include <algorithm>
#include <cstdint>
#include <iostream>
#include <mutex>
#include <optional>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

struct HlcStamp {
    uint64_t physicalMs = 0;
    uint64_t logical = 0;
    string originRegion;

    bool operator>(const HlcStamp& o) const {
        if (physicalMs != o.physicalMs) return physicalMs > o.physicalMs;
        if (logical != o.logical) return logical > o.logical;
        return originRegion > o.originRegion;
    }
};

struct LwwValue {
    string value;
    HlcStamp stamp;
};

// PN-Counter CRDT: positive map per region minus negative map per region
struct PnCounter {
    unordered_map<string, uint64_t> incByRegion;
    unordered_map<string, uint64_t> decByRegion;

    void increment(const string& region, uint64_t delta = 1) {
        incByRegion[region] += delta;
    }

    void decrement(const string& region, uint64_t delta = 1) {
        decByRegion[region] += delta;
    }

    void merge(const PnCounter& other) {
        for (const auto& [r, v] : other.incByRegion) {
            incByRegion[r] = max(incByRegion[r], v);
        }
        for (const auto& [r, v] : other.decByRegion) {
            decByRegion[r] = max(decByRegion[r], v);
        }
    }

    int64_t value() const {
        uint64_t pos = 0, neg = 0;
        for (const auto& [_, v] : incByRegion) pos += v;
        for (const auto& [_, v] : decByRegion) neg += v;
        return static_cast<int64_t>(pos) - static_cast<int64_t>(neg);
    }
};

struct ReplicationDelta {
    string key;
    bool isCounter = false;
    LwwValue lww;
    PnCounter counter;
};

class ActiveActiveRegion {
private:
    mutable mutex mtx;
    string regionId;
    uint64_t hlcPhys = 0;
    uint64_t hlcLog = 0;

    unordered_map<string, LwwValue> lwwStore;
    unordered_map<string, PnCounter> counterStore;
    vector<ReplicationDelta> pendingOutbox;

    HlcStamp tickLocal(uint64_t nowPhysMs) {
        if (nowPhysMs > hlcPhys) {
            hlcPhys = nowPhysMs;
            hlcLog = 0;
        } else {
            ++hlcLog;
        }
        return HlcStamp{hlcPhys, hlcLog, regionId};
    }

    void observeRemote(const HlcStamp& remote, uint64_t nowPhysMs) {
        uint64_t prevPhys = hlcPhys;
        hlcPhys = max({prevPhys, nowPhysMs, remote.physicalMs});
        if (hlcPhys == prevPhys && hlcPhys == remote.physicalMs) {
            hlcLog = max(hlcLog, remote.logical) + 1;
        } else if (hlcPhys == remote.physicalMs) {
            hlcLog = remote.logical + 1;
        } else if (hlcPhys == prevPhys) {
            ++hlcLog;
        } else {
            hlcLog = 0;
        }
    }

public:
    explicit ActiveActiveRegion(string id) : regionId(move(id)) {}

    void putLww(const string& key, const string& val, uint64_t nowPhysMs) {
        lock_guard<mutex> lk(mtx);
        HlcStamp st = tickLocal(nowPhysMs);
        lwwStore[key] = LwwValue{val, st};
        pendingOutbox.push_back(ReplicationDelta{key, false, lwwStore[key], {}});
    }

    void addCounter(const string& key, int64_t delta, uint64_t nowPhysMs) {
        lock_guard<mutex> lk(mtx);
        (void)tickLocal(nowPhysMs);
        auto& c = counterStore[key];
        if (delta >= 0) c.increment(regionId, static_cast<uint64_t>(delta));
        else c.decrement(regionId, static_cast<uint64_t>(-delta));
        pendingOutbox.push_back(ReplicationDelta{key, true, {}, c});
    }

    vector<ReplicationDelta> drainOutbox() {
        lock_guard<mutex> lk(mtx);
        vector<ReplicationDelta> out = move(pendingOutbox);
        pendingOutbox.clear();
        return out;
    }

    void applyRemoteDeltas(const vector<ReplicationDelta>& deltas, uint64_t nowPhysMs) {
        lock_guard<mutex> lk(mtx);
        for (const auto& d : deltas) {
            if (!d.isCounter) {
                observeRemote(d.lww.stamp, nowPhysMs);
                auto it = lwwStore.find(d.key);
                if (it == lwwStore.end() || d.lww.stamp > it->second.stamp) {
                    lwwStore[d.key] = d.lww;
                }
            } else {
                counterStore[d.key].merge(d.counter);
            }
        }
    }

    optional<string> getLww(const string& key) const {
        lock_guard<mutex> lk(mtx);
        auto it = lwwStore.find(key);
        if (it == lwwStore.end()) return nullopt;
        return it->second.value;
    }

    int64_t getCounter(const string& key) const {
        lock_guard<mutex> lk(mtx);
        auto it = counterStore.find(key);
        if (it == counterStore.end()) return 0;
        return it->second.value();
    }
};

class GlobalActiveActiveRouter {
private:
    mutable mutex mtx;
    unordered_map<string, ActiveActiveRegion> regions;
    // userId -> sticky regionId for read-your-own-writes
    unordered_map<string, string> stickyRegionByUser;

public:
    void addRegion(const string& regionId) {
        lock_guard<mutex> lk(mtx);
        regions.emplace(regionId, ActiveActiveRegion(regionId));
    }

    string resolveReadRegion(const string& userId, const string& nearestRegion) {
        lock_guard<mutex> lk(mtx);
        auto it = stickyRegionByUser.find(userId);
        if (it != stickyRegionByUser.end() && regions.count(it->second)) {
            return it->second;
        }
        return nearestRegion;
    }

    void writeLww(const string& userId, const string& regionId,
                  const string& key, const string& val, uint64_t nowPhysMs) {
        lock_guard<mutex> lk(mtx);
        stickyRegionByUser[userId] = regionId;
        regions.at(regionId).putLww(key, val, nowPhysMs);
    }

    void writeCounter(const string& userId, const string& regionId,
                      const string& key, int64_t delta, uint64_t nowPhysMs) {
        lock_guard<mutex> lk(mtx);
        stickyRegionByUser[userId] = regionId;
        regions.at(regionId).addCounter(key, delta, nowPhysMs);
    }

    // Simulates async replication round across all peer regions
    void replicateAllRegionsAsync(uint64_t nowPhysMs) {
        lock_guard<mutex> lk(mtx);
        vector<pair<string, vector<ReplicationDelta>>> batches;
        for (auto& [rid, reg] : regions) {
            auto out = reg.drainOutbox();
            if (!out.empty()) batches.push_back({rid, move(out)});
        }
        for (const auto& [srcId, deltas] : batches) {
            for (auto& [dstId, reg] : regions) {
                if (dstId != srcId) {
                    reg.applyRemoteDeltas(deltas, nowPhysMs);
                }
            }
        }
    }

    optional<string> readLww(const string& userId, const string& nearestRegion, const string& key) {
        string rId = resolveReadRegion(userId, nearestRegion);
        lock_guard<mutex> lk(mtx);
        return regions.at(rId).getLww(key);
    }

    int64_t readCounter(const string& regionId, const string& key) const {
        lock_guard<mutex> lk(mtx);
        return regions.at(regionId).getCounter(key);
    }
};

int main() {
    GlobalActiveActiveRouter g;
    g.addRegion("us-east");
    g.addRegion("eu-west");

    // Concurrent counter increments in both regions before replication sync
    g.writeCounter("u1", "us-east", "likes:post_1", +5, 1000);
    g.writeCounter("u2", "eu-west", "likes:post_1", +3, 1000);

    // Concurrent LWW writes to profile bio: eu-west has slightly higher HLC physical timestamp
    g.writeLww("u1", "us-east", "bio:u1", "C++ Systems Engineer", 2000);
    g.writeLww("u1", "eu-west", "bio:u1", "Distributed Systems & C++", 2005);

    // Before sync: u1 reading from nearest eu-west sees eu-west value via sticky/local read
    cout << "Before sync -> us-east likes=" << g.readCounter("us-east", "likes:post_1")
         << " | eu-west likes=" << g.readCounter("eu-west", "likes:post_1") << "\n";

    // After async cross-region replication: both regions converge on counter=8 and LWW winner!
    g.replicateAllRegionsAsync(2010);
    cout << "After sync -> us-east likes=" << g.readCounter("us-east", "likes:post_1")
         << " | eu-west likes=" << g.readCounter("eu-west", "likes:post_1")
         << " | resolved bio=" << g.readLww("u1", "eu-west", "bio:u1").value_or("") << "\n";
    return 0;
}
```

---

## 3. Compile & Run
```bash
g++ -std=c++17 -pthread multi_region_active_active_lld.cpp -o multi_region_active_active_lld
./multi_region_active_active_lld
```

---

## 4. Code Walkthrough & Follow-Up Questions

### Code Walkthrough
- **`PnCounter` CRDT:** Tracks per-region increment and decrement maps so concurrent increments in `us-east` (`+5`) and `eu-west` (`+3`) merge cleanly to `8` without losing either write.
- **Sticky Region Routing (`resolveReadRegion`):** Routes a user's reads back to their sticky write region so they observe their own recent writes even before async replication finishes.

### Implementation-Focused Follow-Ups
1. **Why track `incByRegion` and `decByRegion` per `regionId` inside `PnCounter` instead of storing a single `int64_t` count?**
   - A single integer cannot merge concurrent increments/decrements from two regions without double-counting or overwriting; per-region maps with `max()` per entry make `merge()` idempotent, commutative, and associative.
2. **Why include `originRegion` as a tie-breaker in `HlcStamp::operator>`?**
   - Guarantees a strict, deterministic total order if two regions ever produce the exact same `(physicalMs, logical)` pair.
3. **What is a downside of permanent sticky session routing if a user's sticky region experiences a sudden outage?**
   - If the sticky region goes down, `resolveReadRegion` must detect region unavailability and fail over to a healthy peer region rather than pinning to a dead region.
