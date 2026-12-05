---
title: "Consensus & Leader Election"
order: 1125
subsection: "HLD Concepts - Caching, Coordination, and Consensus"
tags: [hld, system-design, topic-25]
---

# Consensus & Leader Election — Complete SDE2 Interview Guide

Distributed consensus allows a cluster of unreliable nodes to agree on a single sequence of state transitions—underpinning metadata stores (**etcd**, **ZooKeeper**, **Consul**), strongly consistent databases (**CockroachDB**, **TiKV**, **Spanner**), and automated leader election.

You should be able to explain:
- Why majority quorum ($\lfloor N/2 \rfloor + 1$) tolerates $F$ failures with $2F + 1$ nodes (and why clusters use odd node counts like 3 or 5)
- How **Raft** works: **Leader Election** (`Term`, `RequestVote`, randomized election timeouts) and **Log Replication** (`AppendEntries`, `commitIndex`)
- How **Paxos** compares conceptually to Raft (Proposers/Acceptors/Learners vs. Strong Leader + contiguous log)
- Why leaderless gossip protocols (Dynamo/Cassandra) differ from strict consensus
- Follow-up questions an interviewer might ask

---

## 1. Majority Quorum Math & Cluster Sizing

In a cluster of $N$ nodes, a majority quorum requires:

$$Q = \left\lfloor \frac{N}{2} \right\rfloor + 1$$

| Cluster Size ($N$) | Majority Quorum ($Q$) | Max Node Failures Tolerated ($F$) | Why Even Sizes Are Avoided |
| :--- | :--- | :--- | :--- |
| **1 node** | 1 | 0 | No fault tolerance |
| **3 nodes** | 2 | **1** | Standard production minimum |
| **4 nodes** | 3 | **1** | Same fault tolerance as 3 nodes, higher quorum overhead! |
| **5 nodes** | 3 | **2** | Standard high-resilience setup (survives maintenance + 1 crash) |
| **7 nodes** | 4 | **3** | Rare; write latency grows across 4-node quorum |

Because any two majorities of size $\lfloor N/2 \rfloor + 1$ overlap by at least one node, at most **one leader can be elected per Term**, and every newly elected leader is guaranteed to hold all previously committed log entries.

---

## 2. How Raft Consensus Works

```text
                  Timeout (no heartbeat)
   [ FOLLOWER ] -------------------------> [ CANDIDATE ]
        ^                                   |         |
        |  Discovers higher Term            | Wins    | Split vote
        |  or valid Leader                  | Quorum  | (random backoff)
        +-----------------------------------+         v
                                            [  LEADER  ]
                                        (Replicates AppendEntries
                                         & sends heartbeats)
```

### Two Core Safety Rules in Raft
1. **Election Safety & Log Completeness:** A candidate only receives a voter's vote if the candidate's log is **at least as up-to-date** as the voter's log (comparing `lastLogTerm`, then `lastLogIndex`). Thus a stale node can never win an election and overwrite committed entries.
2. **Commitment Rule:** A log entry is marked **committed** once the leader replicates it to a majority of nodes—and Raft leaders only commit entries from their *current* term directly (indirectly committing older-term entries prior to it).

---

## 3. SDE2 Interview Follow-Up Questions & Answers

**Q1. Why does Raft use randomized election timeouts (e.g., 150–300 ms)?**
If all followers timed out at the exact same millisecond after a leader crash, they would all become candidates simultaneously and vote for themselves—causing repeated **split votes**. Randomizing election timeouts ensures one follower wakes up first, collects a majority of votes, and suppresses other candidates with heartbeats.

**Q2. How do you serve linearizable reads in a Raft cluster without hitting disk on every read?**
If a leader responds to a read locally without checking anything, it might have been deposed by a network partition and serve stale data! Two solutions:
1. **ReadIndex:** The leader records its current `commitIndex`, sends a round of heartbeats to a majority quorum to confirm it is still leader, and serves the read once `lastApplied >= readIndex`.
2. **Leader Lease:** Using bounded clock drift, the leader holds a short lease renewed by quorum heartbeats during which no other node can start an election.

**Q3. What is the difference between Paxos and Raft?**
Single-decree Paxos decides one value at a time using Proposers, Acceptors, and Learners; Multi-Paxos optimizes repeated rounds with a stable leader, leaving gaps/out-of-order log slots possible that must be reconciled. **Raft** was specifically designed for understandability by enforcing a **strong leader** and strictly contiguous sequential log entries from leader to followers.

**Q4. Can a 5-node Raft cluster span 2 Availability Zones (3 nodes in AZ-1, 2 nodes in AZ-2)?**
Not for full AZ fault tolerance! If AZ-1 goes down, AZ-2 only has 2 of 5 nodes (< quorum of 3), so the entire cluster halts. Always spread nodes across **$\ge 3$ Availability Zones** (e.g., `1 + 1 + 1` for 3 nodes, or `2 + 2 + 1` for 5 nodes) so losing any single AZ still leaves a surviving majority quorum.

**Q5. What is the FLP Impossibility Theorem in plain engineering terms?**
The FLP result proves that in a purely *asynchronous* network (where message delays are completely unbounded), no deterministic consensus protocol can guarantee both safety and liveness against even 1 crash failure. Practical protocols like Raft and Paxos bypass FLP by preserving **safety** unconditionally while relying on **timeouts (partial synchrony)** to achieve **liveness** once the network stabilizes.

---

## 4. Quick Revision Sheet

| Concept | One-Line Summary |
| :--- | :--- |
| **Majority Quorum** | $\lfloor N/2 \rfloor + 1$ nodes; 3 nodes tolerate 1 failure, 5 tolerate 2 |
| **Raft Roles** | `Follower -> Candidate -> Leader` governed by monotonic `Term` numbers |
| **Election Restriction** | Voters reject candidates whose log is less up-to-date than their own |
| **ReadIndex** | Confirms leadership via majority heartbeat before serving linearizable reads |
| **Multi-AZ Placement** | Spread across $\ge 3$ AZs (`1+1+1` or `2+2+1`) so 1 AZ outage keeps quorum |

<!-- HLD_SUPPLEMENTAL_GUIDES_START -->

## Supplemental Deep Dives

## Supplemental Guide 39 — Consensus Algorithms (Paxos, Raft & Quorum Agreement)

* **Category:** Distributed System and Microservices
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** State Machine Replication, Leader Election, Log Replication, Term / Epoch & Majority Quorum (`N/2 + 1`)

---

### [Topic 39] 1. Detailed Explanation

A **consensus algorithm** enables a group of distributed nodes to **agree on a single sequence of values/commands** (such as a replicated log or cluster leader) even when some nodes crash or messages are delayed/lost—as long as a **strict majority (`quorum = floor(N / 2) + 1`)** of nodes remain live and able to communicate.

#### Core Properties & How Raft / Paxos Work
1. **Majority Quorum Intersection:** Any two majorities in a group of `N` nodes share **at least one common node** (`Q1 ∩ Q2 ≠ ∅`), ensuring a newly elected leader has seen all previously committed entries.
2. **Terms / Ballots (Monotonic Epochs):** Logical time divided into increasing `term` numbers; stale leaders from older terms are rejected when they try to commit or campaign.
3. **Leader Election & Log Replication (Raft):**
   * One node is elected **Leader** for a `term`; all client writes go through the Leader, which appends to its local log and replicates `AppendEntries` to followers.
   * Once a **majority (`>= N/2 + 1`)** of nodes persist an entry in the current term, the entry is **committed** and applied to each node's deterministic **state machine**.

---

### [Topic 39] 2. Example with Walkthrough

#### Scenario: `3`-Node Raft Group Surviving `1` Node Crash
* Nodes: `N1` (Leader, term `3`), `N2` (Follower), `N3` (Follower). Quorum = `2`.
1. Client writes `SET lock:order_9 = w1`.
2. `N1` appends to its log and sends `AppendEntries(term=3, entry)` to `N2` and `N3`.
3. `N2` persists and ACKs (`2` nodes total: `N1` + `N2` $\ge 2$ majority) $\to$ entry is **committed**, even if `N3` is slow or down.
4. Now `N1` crashes: `N2` or `N3` times out on leader heartbeats, increments to `term = 4`, requests votes, and gets majority (`2/3` votes) because whichever node holds the latest committed entry wins election—preserving **committed state** across failover.

---

### [Topic 39] Interview Patterns & When to Apply
* **Where Consensus Is Used:** You rarely code Raft/Paxos from scratch in an interview, but you **do** use systems built on them (`etcd`, `ZooKeeper`, `Consul`, `Spanner`, `CockroachDB`, `Kafka KRaft`) for **leader election, metadata/configuration stores, distributed locks/leases, and strongly consistent replicated state**.
* **Keep Consensus Groups Small (`3` or `5`):** Every write requires majority network round trips across the consensus group; larger groups (`15+` nodes) slow down writes without increasing failure tolerance beyond $\lfloor (N-1)/2 \rfloor$.

---

### [Topic 39] Tradeoffs
| Aspect | Consensus-Replicated State (Raft / Paxos) | Asynchronous Leader-Follower Replication |
| :--- | :--- | :--- |
| **Consistency** | Strong consistency / linearizable log commit on majority | Eventual / lag-bounded consistency on async replicas |
| **Write Latency** | Bounded by network RTT to a majority of voting replicas | Faster local commit (async) or single-replica wait |
| **Availability Under Partition** | Minority partition **cannot** elect a leader or commit writes | Can allow writes on isolated side, risking split-brain/divergence without fencing |

---

### [Topic 39] Interview Follow-Ups & Q&A
1. **Q: Why does a `5`-node Raft cluster tolerate `2` failures, whereas a `4`-node cluster also tolerates only `1` failure?**
   * **A:** Majority quorum for `4` nodes is `3` (can lose at most `4 - 3 = 1` node); majority quorum for `5` nodes is `3` (can lose up to `5 - 3 = 2` nodes)—so odd sizes (`3`, `5`, `7`) give better fault tolerance per node added.
2. **Q: Why must a leader in Raft only commit entries from its *current* term by counting replicas rather than committing old-term entries by count alone?**
   * **A:** Figure 8 of the Raft paper shows that an earlier uncommitted entry from a prior term could otherwise be overwritten by a later leader that didn't have it; counting current-term replication plus log-completeness election rules guarantees safety.

<!-- HLD_SUPPLEMENTAL_GUIDES_END -->

<!-- HLD_CODE_TAB -->

# C++ Raft Consensus Simulator (Leader Election, Quorum Voting & Log Replication) — SDE2 LLD Implementation

We'll implement a self-contained **Raft Consensus Cluster Simulator** in C++17 demonstrating:
1. **Term-Based Leader Election (`RequestVote`)** enforcing majority quorum ($\lfloor N/2 \rfloor + 1$) and **Log Up-To-Date Safety Checks**
2. **Log Replication (`AppendEntries`)** propagating commands from Leader to Followers and advancing `commitIndex` once a majority acknowledges
3. **Partition & Split-Brain Resilience:** Demonstrating that an isolated minority partition cannot elect a leader or commit writes, while the majority partition continues operating

---

## 1. Design

```text
RaftCluster (N nodes, connected[i][j] adjacency matrix for partition testing)
 └── RaftNode[0..N-1]:
       ├── currentTerm, votedFor, role (FOLLOWER | CANDIDATE | LEADER)
       ├── log: vector<LogEntry command} index, {term,>, commitIndex
       ├── startElection(candidateId) -> sends RequestVote RPCs to reachable peers
       └── replicateCommand(leaderId, cmd) -> sends AppendEntries RPCs -> commits on majority
```

---

## 2. Complete C++17 Code (`raft_consensus_sim.cpp`)

```cpp
#include <algorithm>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

enum class RaftRole { FOLLOWER, CANDIDATE, LEADER };

struct LogEntry {
    int term;
    int index;
    string command;
};

struct RaftNode {
    int id;
    int currentTerm = 0;
    int votedFor = -1;
    RaftRole role = RaftRole::FOLLOWER;
    vector<LogEntry> log; // 1-indexed logically; index 0 is dummy sentinel
    int commitIndex = 0;

    explicit RaftNode(int nodeId) : id(nodeId) {
        log.push_back(LogEntry{0, 0, ""}); // Sentinel at index 0
    }

    int lastLogIndex() const { return log.back().index; }
    int lastLogTerm() const { return log.back().term; }

    void stepDownIfHigherTerm(int remoteTerm) {
        if (remoteTerm > currentTerm) {
            currentTerm = remoteTerm;
            role = RaftRole::FOLLOWER;
            votedFor = -1;
        }
    }
};

class RaftCluster {
private:
    vector<RaftNode> nodes;
    vector<vector<bool>> linkUp;

    int quorumSize() const {
        return static_cast<int>(nodes.size() / 2) + 1;
    }

    // Raft Section 5.4.1: Voter rejects candidate with less up-to-date log
    bool handleRequestVote(int voterId, int candidateId, int term,
                           int candLastIdx, int candLastTerm) {
        RaftNode& voter = nodes[voterId];
        voter.stepDownIfHigherTerm(term);

        if (term < voter.currentTerm) {
            return false;
        }

        bool logOk = (candLastTerm > voter.lastLogTerm()) ||
                     (candLastTerm == voter.lastLogTerm() && candLastIdx >= voter.lastLogIndex());

        if ((voter.votedFor == -1 || voter.votedFor == candidateId) && logOk) {
            voter.votedFor = candidateId;
            return true;
        }
        return false;
    }

    bool handleAppendEntries(int followerId, int leaderId, int term,
                             int prevLogIdx, int prevLogTerm,
                             const vector<LogEntry>& entries, int leaderCommit) {
        (void)leaderId;
        RaftNode& follower = nodes[followerId];
        follower.stepDownIfHigherTerm(term);

        if (term < follower.currentTerm) {
            return false;
        }
        follower.role = RaftRole::FOLLOWER;

        // Log consistency check at prevLogIdx
        if (prevLogIdx > follower.lastLogIndex() ||
            follower.log[prevLogIdx].term != prevLogTerm) {
            return false;
        }

        // Truncate conflicting suffix and append new entries
        for (const auto& entry : entries) {
            if (entry.index <= follower.lastLogIndex()) {
                if (follower.log[entry.index].term != entry.term) {
                    follower.log.resize(entry.index);
                    follower.log.push_back(entry);
                }
            } else {
                follower.log.push_back(entry);
            }
        }

        if (leaderCommit > follower.commitIndex) {
            follower.commitIndex = min(leaderCommit, follower.lastLogIndex());
        }
        return true;
    }

public:
    explicit RaftCluster(int numNodes)
        : linkUp(numNodes, vector<bool>(numNodes, true)) {
        for (int i = 0; i < numNodes; ++i) {
            nodes.emplace_back(i);
        }
    }

    void setPartition(int a, int b, bool connected) {
        linkUp[a][b] = linkUp[b][a] = connected;
    }

    bool triggerElection(int candidateId) {
        RaftNode& cand = nodes[candidateId];
        cand.currentTerm += 1;
        cand.role = RaftRole::CANDIDATE;
        cand.votedFor = candidateId;
        int votes = 1; // Self-vote

        for (int peer = 0; peer < static_cast<int>(nodes.size()); ++peer) {
            if (peer == candidateId || !linkUp[candidateId][peer]) continue;
            if (handleRequestVote(peer, candidateId, cand.currentTerm,
                                  cand.lastLogIndex(), cand.lastLogTerm())) {
                ++votes;
            }
        }

        if (votes >= quorumSize()) {
            cand.role = RaftRole::LEADER;
            cout << "[ELECTION WON] Node " << candidateId << " elected LEADER for term="
                 << cand.currentTerm << " (votes=" << votes << "/" << nodes.size() << ")\n";
            return true;
        }

        cand.role = RaftRole::FOLLOWER;
        cout << "[ELECTION FAILED] Node " << candidateId << " got " << votes
             << "/" << nodes.size() << " votes (need quorum=" << quorumSize() << ")\n";
        return false;
    }

    bool clientAppendCommand(int leaderId, const string& cmd) {
        RaftNode& leader = nodes[leaderId];
        if (leader.role != RaftRole::LEADER) {
            cout << "[REJECT] Node " << leaderId << " is not LEADER\n";
            return false;
        }

        int prevIdx = leader.lastLogIndex();
        int prevTerm = leader.lastLogTerm();
        LogEntry newEntry{leader.currentTerm, prevIdx + 1, cmd};
        leader.log.push_back(newEntry);

        int acks = 1; // Leader itself
        for (int peer = 0; peer < static_cast<int>(nodes.size()); ++peer) {
            if (peer == leaderId || !linkUp[leaderId][peer]) continue;
            if (handleAppendEntries(peer, leaderId, leader.currentTerm,
                                    prevIdx, prevTerm, {newEntry}, leader.commitIndex)) {
                ++acks;
            }
        }

        if (acks >= quorumSize()) {
            leader.commitIndex = newEntry.index;
            // Propagate updated commitIndex to reachable followers
            for (int peer = 0; peer < static_cast<int>(nodes.size()); ++peer) {
                if (peer != leaderId && linkUp[leaderId][peer]) {
                    handleAppendEntries(peer, leaderId, leader.currentTerm,
                                        leader.lastLogIndex(), leader.lastLogTerm(),
                                        {}, leader.commitIndex);
                }
            }
            cout << "[COMMITTED] index=" << newEntry.index << " cmd='" << cmd
                 << "' acks=" << acks << "/" << nodes.size() << "\n";
            return true;
        }

        cout << "[UNCOMMITTED] Lost quorum for cmd='" << cmd << "' (acks=" << acks << ")\n";
        return false;
    }
};

int main() {
    RaftCluster raft(5); // 5 nodes -> quorum = 3

    // 1. Node 0 wins election and replicates two commands
    raft.triggerElection(0);
    raft.clientAppendCommand(0, "SET balance=500");
    raft.clientAppendCommand(0, "SET owner=sahil");

    // 2. Network partition isolates {0, 1} (minority=2) from {2, 3, 4} (majority=3)
    for (int a : {0, 1}) {
        for (int b : {2, 3, 4}) {
            raft.setPartition(a, b, false);
        }
    }

    // Old Leader Node 0 in minority CANNOT commit new writes!
    raft.clientAppendCommand(0, "SET stale_write=999");

    // Node 3 in majority partition wins Term 2 election and commits safely
    raft.triggerElection(3);
    raft.clientAppendCommand(3, "SET balance=750");
    return 0;
}
```

---

## 3. Compile and Run

```bash
g++ -std=c++17 raft_consensus_sim.cpp -o raft_consensus_sim
./raft_consensus_sim
```

---

## 4. Key C++ & SDE2 Walkthrough

- **Split-Brain Prevention in Action:** Even though old Leader `Node 0` still thinks it is leader right after the network partition, `clientAppendCommand(0, ...)` only receives 2 ACKs (< quorum of 3) and refuses to commit—while `Node 3` in the majority partition `{2, 3, 4}` elects a new leader at `term=2` and commits `"SET balance=750"`.
- **Log Completeness Guard (`logOk` in `handleRequestVote`):** Ensures a node in `{0, 1}` that missed `"SET balance=750"` could never win a future election over `{2, 3, 4}` once the partition heals.
