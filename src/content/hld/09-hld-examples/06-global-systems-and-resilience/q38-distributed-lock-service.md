---
title: "Q38: Design a Distributed Lock Service (Chubby/ZooKeeper)"
order: 1338
subsection: "HLD Examples - Global Systems and Resilience"
tags: [hld, system-design, example, q38]
---

# Q38: Design a Distributed Lock Service (Chubby/ZooKeeper) — Comprehensive SDE2 HLD Interview Guide

## 1. Problem Overview & Interview Positioning
A distributed lock and coordination service provides coarse-grained distributed locks, leader election, session leases, ephemeral nodes, and asynchronous watch/notification primitives with **linearizability / strict consistency** across a fault-tolerant consensus cluster—so distributed clients can coordinate safely without split-brain or constant busy-polling.

In Tier-1 interviews (Google, Microsoft), Q38 tests **Raft/Paxos consensus for linearizable metadata & lock state**, **session heartbeats, lease timeouts & ephemeral node cleanup**, **fencing tokens to prevent stale lock holders from corrupting shared state after a GC pause**, and **watchers/event notifications vs. client polling**.

---

## 2. Clarifying Questions to Ask First
Before designing consensus groups, leases, and watchers, clarify lock and session semantics:
1. **Lock Granularity & Hold Duration:** Is this for coarse-grained distributed coordination/leader election (seconds to minutes) rather than fine-grained per-row DB locks (milliseconds)?
2. **Stale Lock Holder Protection:** Do downstream storage/resource services enforce **fencing tokens** so a client whose lease expired during a GC pause cannot overwrite state?
3. **Client Watch Semantics:** Should waiting clients register **watches/notifications** when a lock/node changes instead of polling repeatedly?
4. **Cluster Scale:** How many client sessions, lock operations/sec, and consensus replicas (`3` or `5` nodes) do we target?

---

## 3. Capacity Estimation & Back-of-the-Envelope Math
Suppose a coordination cluster has `5` consensus nodes (tolerating `2` node failures with quorum `3` of `5`), `50,000` active client sessions sending heartbeats every `5s` (`~10,000` heartbeats/sec), and `5,000` lock acquire/release/watch ops/sec:
- **Why Keep State Small & In-Memory + WAL:** Consensus replication across a quorum (`3` of `5` nodes) is bounded by network RTTs and log append throughput; keeping coordination metadata compact (lock paths, session IDs, lease expiry, monotonic fencing tokens, ephemeral flags) in memory backed by a replicated Raft/Paxos WAL keeps reads/writes fast and predictable.
- **Heartbeat & Lease Sizing:** If a client misses heartbeats beyond `session_timeout` (e.g., `15–30s`), the session is expired, its ephemeral lock nodes are deleted, and waiting watchers are notified—while a slightly longer lease reduces false expirations during brief network hiccups at the cost of slower failover when a client truly dies.

---

## 4. API Design & Data Model

### Lock, Session & Watch APIs
- **Create Session:** `POST /v1/sessions` (`{"lease_ttl_sec": 20}`) $\rightarrow$ `{"session_id": "sess_91", "heartbeat_interval_sec": 5}`.
- **Heartbeat:** `POST /v1/sessions/{session_id}/heartbeat`.
- **Acquire Lock (Ephemeral):** `POST /v1/locks/{lock_name}/acquire` (`{"session_id": "sess_91", "ephemeral": true}`) $\rightarrow$ `{"acquired": true, "fencing_token": 104}` or `{"acquired": false, "holder_session": "sess_77"}`.
- **Release Lock:** `POST /v1/locks/{lock_name}/release` (`{"session_id": "sess_91", "fencing_token": 104}`).

### Core Data Models
- **Lock Node:** `lock_path`, `owner_session_id`, `fencing_token` (strictly increasing `uint64_t`), `ephemeral` (`bool`), `version`.
- **Client Session:** `session_id`, `last_heartbeat_ms`, `lease_expires_at_ms`, `owned_ephemeral_locks[]`.
- **Watch Registration:** `(lock_path, client_callback/stream)` triggered once on state transition (e.g., lock released/deleted).

---

## 5. High-Level Architecture & Real-World Engineering Examples

```text
[Client A] --(Session + Heartbeat + Acquire Lock + Watch)--> [Consensus Leader (Raft/Paxos)]
                                                                 |-- (1) Replicate log to quorum
                                                                 |-- (2) Assign monotonic fencing_token
                                                                 +-- (3) Expire dead sessions -> delete ephemeral lock
                                                                            |
[Client B (Waiting)] <-------(Async Watch Notification on release/expiry)-----+
```

### Real-World Examples & Industry Patterns
- **Fencing Tokens (Kleppmann / Chubby Pattern):** Suppose Client A gets a lock with `fencing_token = 33`, hits a long GC pause, and its lease expires. Client B acquires the lock with `fencing_token = 34` and writes to a storage service. When Client A wakes up and tries to write, the storage service rejects writes carrying `token < 34`—preventing split-brain data corruption.
- **Ephemeral Nodes + Watchers (ZooKeeper style):** Locks tied to a client's session are **ephemeral**: if the client crashes and stops heartbeating, the lock disappears automatically when the session expires, and watchers wake up the next contender without constant polling.

---

## 6. How to Answer Theoretically in an Interview (Model Script)
1. **Replicate Lock State via Consensus:** *"I'll replicate lock metadata and leases through a Raft/Paxos consensus group so lock state is linearizable and survives leader/node failures."*
2. **Pair Leases & Ephemeral Nodes with Fencing Tokens:** *"Locks are bound to heartbeated sessions (ephemeral on disconnect/expiry) and issue a monotonically increasing fencing token so a stalled client can't clobber state after losing its lease."*
3. **Use Watchers Instead of Polling:** *"Waiting clients register watches to be notified asynchronously when a lock is released rather than hammering the cluster with tight polling loops."*

---

## 7. Deep-Dive Follow-Up Topics & Detailed Explanations

### Follow-Up 1: How do you prevent a lock holder from corrupting shared resources if a GC pause causes its lease to expire?
Issue a **monotonically increasing `fencing_token`** each time a lock is granted/re-acquired, pass that token with every downstream state mutation, and have the downstream resource/storage layer reject any request whose `fencing_token` is lower than the highest token already seen. Leases alone cannot stop a paused process from firing a delayed network packet—fencing tokens enforce safety at the resource boundary.

### Follow-Up 2: How do you prevent thousands of waiting clients from polling the lock service constantly?
Support **watches / push notifications** on lock/path changes: a client that fails to acquire a lock subscribes to changes on that lock path and sleeps/waits until notified that the current holder released or expired the lock, then attempts acquisition.

### Follow-Up 3: Why must writes/acquisitions go through the consensus leader rather than any follower?
Allowing uncoordinated writes or lock grants on followers could violate linearizability or grant the same exclusive lock to two clients during a partition/failover; routing mutating operations through the consensus leader (and validating leadership/quorum) preserves strict consistency.

<!-- HLD_CODE_TAB -->

# Q38: C++17 LLD Implementation & Interview Follow-Ups — Distributed Lock Service

## 1. LLD Design Overview
This C++17 implementation models a core **Session Lease Manager, Ephemeral Lock Store with Monotonic Fencing Tokens & Watchers** with:
- **Session Heartbeats & Lease Expiry** (`createSession`, `heartbeat`, `expireSessions`) automatically releasing ephemeral locks when a session's lease expires.
- **Fenced Acquire & Release + Watchers** (`tryAcquire`, `release`, `registerWatcher`) issuing strictly increasing `fencingToken`s and notifying waiting watchers on release/expiry.

---

## 2. Complete C++17 Code (`distributed_lock_service_lld.cpp`)

```cpp
#include <cstdint>
#include <iostream>
#include <mutex>
#include <optional>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

struct SessionInfo {
    string sessionId;
    long long leaseTtlSec;
    long long expiresAtSec;
};

struct LockRecord {
    string lockPath;
    string ownerSessionId;
    uint64_t fencingToken = 0;
    bool ephemeral = true;
};

struct AcquireResponse {
    bool acquired;
    uint64_t fencingToken;
    string currentOwner;
};

class DistributedLockService {
private:
    mutable mutex mtx;
    uint64_t sessSeq = 100;
    uint64_t fenceCounter = 0;

    unordered_map<string, SessionInfo> sessions;
    unordered_map<string, LockRecord> locks;
    // lockPath -> list of waiting client/watcher names notified on release/expiry
    unordered_map<string, vector<string>> watchersByPath;
    vector<string> emittedNotifications;

    void notifyAndClearWatchersLocked(const string& lockPath, const string& reason) {
        auto it = watchersByPath.find(lockPath);
        if (it == watchersByPath.end()) return;
        for (const auto& client : it->second) {
            emittedNotifications.push_back(client + ":" + lockPath + ":" + reason);
        }
        watchersByPath.erase(it);
    }

public:
    string createSession(long long nowSec, long long leaseTtlSec = 20) {
        lock_guard<mutex> lk(mtx);
        string sid = "sess_" + to_string(++sessSeq);
        sessions[sid] = SessionInfo{sid, leaseTtlSec, nowSec + leaseTtlSec};
        return sid;
    }

    bool heartbeat(const string& sessionId, long long nowSec) {
        lock_guard<mutex> lk(mtx);
        auto it = sessions.find(sessionId);
        if (it == sessions.end()) return false;
        if (nowSec >= it->second.expiresAtSec) {
            // Session already expired; purge it
            sessions.erase(it);
            return false;
        }
        it->second.expiresAtSec = nowSec + it->second.leaseTtlSec;
        return true;
    }

    // Expires dead sessions and releases their ephemeral locks
    size_t expireSessions(long long nowSec) {
        lock_guard<mutex> lk(mtx);
        vector<string> expiredSids;
        for (const auto& [sid, info] : sessions) {
            if (nowSec >= info.expiresAtSec) {
                expiredSids.push_back(sid);
            }
        }
        for (const auto& sid : expiredSids) {
            sessions.erase(sid);
            vector<string> releasedPaths;
            for (const auto& [path, lr] : locks) {
                if (lr.ephemeral && lr.ownerSessionId == sid) {
                    releasedPaths.push_back(path);
                }
            }
            for (const auto& path : releasedPaths) {
                locks.erase(path);
                notifyAndClearWatchersLocked(path, "SESSION_EXPIRED");
            }
        }
        return expiredSids.size();
    }

    void registerWatcher(const string& lockPath, const string& watcherClientId) {
        lock_guard<mutex> lk(mtx);
        watchersByPath[lockPath].push_back(watcherClientId);
    }

    AcquireResponse tryAcquire(const string& lockPath,
                               const string& sessionId,
                               long long nowSec,
                               bool ephemeral = true) {
        lock_guard<mutex> lk(mtx);
        expireSessionsInternalLocked(nowSec);

        auto sIt = sessions.find(sessionId);
        if (sIt == sessions.end() || nowSec >= sIt->second.expiresAtSec) {
            return AcquireResponse{false, 0, "INVALID_SESSION"};
        }

        auto lIt = locks.find(lockPath);
        if (lIt != locks.end()) {
            if (lIt->second.ownerSessionId == sessionId) {
                // Already held by same session
                return AcquireResponse{true, lIt->second.fencingToken, sessionId};
            }
            return AcquireResponse{false, 0, lIt->second.ownerSessionId};
        }

        uint64_t tok = ++fenceCounter;
        locks[lockPath] = LockRecord{lockPath, sessionId, tok, ephemeral};
        return AcquireResponse{true, tok, sessionId};
    }

    bool release(const string& lockPath, const string& sessionId, uint64_t fencingToken) {
        lock_guard<mutex> lk(mtx);
        auto lIt = locks.find(lockPath);
        if (lIt == locks.end()) return false;
        if (lIt->second.ownerSessionId != sessionId || lIt->second.fencingToken != fencingToken) {
            return false; // Reject stale token or non-owner
        }
        locks.erase(lIt);
        notifyAndClearWatchersLocked(lockPath, "RELEASED");
        return true;
    }

    vector<string> drainNotifications() {
        lock_guard<mutex> lk(mtx);
        vector<string> out = move(emittedNotifications);
        emittedNotifications.clear();
        return out;
    }

private:
    void expireSessionsInternalLocked(long long nowSec) {
        vector<string> expiredSids;
        for (const auto& [sid, info] : sessions) {
            if (nowSec >= info.expiresAtSec) {
                expiredSids.push_back(sid);
            }
        }
        for (const auto& sid : expiredSids) {
            sessions.erase(sid);
            vector<string> releasedPaths;
            for (const auto& [path, lr] : locks) {
                if (lr.ephemeral && lr.ownerSessionId == sid) {
                    releasedPaths.push_back(path);
                }
            }
            for (const auto& path : releasedPaths) {
                locks.erase(path);
                notifyAndClearWatchersLocked(path, "SESSION_EXPIRED");
            }
        }
    }
};

int main() {
    DistributedLockService lockSvc;
    string sA = lockSvc.createSession(/*nowSec=*/100, /*leaseTtlSec=*/15); // Expires at 115
    string sB = lockSvc.createSession(/*nowSec=*/100, /*leaseTtlSec=*/15);

    auto acqA = lockSvc.tryAcquire("/locks/leader", sA, 100, true);
    lockSvc.registerWatcher("/locks/leader", "client_waiter_B");
    auto acqBBlocked = lockSvc.tryAcquire("/locks/leader", sB, 102, true);
    cout << "A acquired token=" << acqA.fencingToken
         << " | B at t=102 acquired=" << acqBBlocked.acquired << "\n";

    // Session A stops heartbeating and expires at t=115 -> B acquires with higher fencingToken=2!
    auto acqBNew = lockSvc.tryAcquire("/locks/leader", sB, 116, true);
    auto notes = lockSvc.drainNotifications();
    cout << "B at t=116 acquired=" << acqBNew.acquired << " token=" << acqBNew.fencingToken
         << " | notifications=" << notes.size()
         << (notes.empty() ? "" : (" (" + notes.front() + ")")) << "\n";

    // Stale A trying to release with old token=1 fails!
    bool staleRelease = lockSvc.release("/locks/leader", sA, acqA.fencingToken);
    cout << "Stale A release=" << staleRelease << "\n";
    return 0;
}
```

---

## 3. Compile & Run
```bash
g++ -std=c++17 -pthread distributed_lock_service_lld.cpp -o distributed_lock_service_lld
./distributed_lock_service_lld
```

---

## 4. Code Walkthrough & Follow-Up Questions

### Code Walkthrough
- **Fencing Token Assignment (`++fenceCounter`):** Every new lock grant receives a strictly higher `fencingToken`, and `release` checks both `ownerSessionId` and `fencingToken`.
- **Watcher Notification on Release or Expiry (`notifyAndClearWatchersLocked`):** Notifies registered watchers once and clears them when the lock becomes free via explicit release or session lease expiry.

### Implementation-Focused Follow-Ups
1. **Why is `tryAcquire` calling `expireSessionsInternalLocked(nowSec)` before checking `locks`?**
   - Ensures an expired session's ephemeral lock is reclaimed immediately on the check path even if the periodic reaper tick hasn't run yet.
2. **Why clear `watchersByPath[lockPath]` after notifying watchers (`notifyAndClearWatchersLocked`)?**
   - Mirrors one-shot watch semantics so the watcher receives the state-change notification and re-registers a fresh watch if it still wants future updates.
3. **In a multi-node Raft cluster, why must session expiry and lock release be replicated through consensus rather than decided independently by a single node?**
   - Prevents split-brain if a partitioned node thinks a session expired while the majority quorum still considers it active.
