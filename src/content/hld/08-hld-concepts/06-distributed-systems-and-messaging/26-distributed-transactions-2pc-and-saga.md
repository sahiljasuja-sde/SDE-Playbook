---
title: "Distributed Transactions (2PC & Saga Pattern)"
order: 1126
subsection: "HLD Concepts - Distributed Systems and Messaging"
tags: [hld, system-design, topic-26]
---

# Distributed Transactions (2PC & Saga Pattern) — Complete SDE2 Interview Guide

When a business workflow spans multiple services or sharded databases—such as booking a trip (Flight + Hotel + Payment) or placing an order (Inventory + Payment + Shipment)—local ACID transactions no longer cover every boundary. At SDE2 level, you must compare **Two-Phase Commit (2PC)** against **Sagas (Choreography vs. Orchestration)** and design compensating actions and idempotency cleanly.

You should be able to explain:
- Why distributed transactions across independent databases/services cannot simply use a single `BEGIN ... COMMIT`
- How **Two-Phase Commit (2PC)** works (`Prepare` -> `Commit/Abort`), why it is **blocking**, and why it hurts availability/latency
- How the **Saga Pattern** achieves eventual consistency across microservices via local ACID steps + **Compensating Transactions**
- **Choreography vs. Orchestration** Sagas and handling semantic rollbacks / out-of-order failures
- Follow-up questions an interviewer might ask

---

## 1. Two-Phase Commit (2PC) vs. Saga Pattern

```text
2PC (Synchronous Atomic Lock-Step):
  Coordinator        Participant A       Participant B
       |-- PREPARE ------>|                   |
       |-- PREPARE ------------------------->|
       |<-- VOTE_COMMIT ---|                   |
       |<-- VOTE_COMMIT ---------------------|
       |-- GLOBAL_COMMIT ->|                   |
       |-- GLOBAL_COMMIT ------------------->|
  *Blocking problem:* If Coordinator crashes after PREPARE, A & B hold locks waiting!

Saga (Asychronous Local TXs + Compensations on Failure):
  [Reserve Seat (OK)] -> [Charge Card (OK)] -> [Reserve Hotel (FAIL!)]
         |                     |                      |
    (Compensate:         (Compensate:           (No compensation
     Release Seat)        Refund Card)            needed — failed here)
```

| Dimension | Two-Phase Commit (2PC) | Saga Pattern (Orchestrated / Choreographed) |
| :--- | :--- | :--- |
| **Consistency Model** | Atomic all-or-nothing across participants | **Eventual consistency** via local ACID transactions + compensations |
| **Locking & Blocking** | Holds locks across phases; **blocking** if coordinator dies mid-protocol | Each step commits its local TX immediately; **non-blocking** |
| **Failure Recovery** | Replays `COMMIT` or `ABORT` once coordinator recovers | Executes compensating actions (`refundPayment`, `releaseInventory`) in reverse order |
| **Latency & Coupling** | High synchronous RTT + tight runtime coupling across services | Decoupled, resilient across long-running or async workflows |
| **Best Fit** | Tightly coupled internal shards/databases with low latency & small scope | Cross-service business workflows (orders, bookings, payouts) |

---

## 2. Choreography vs. Orchestration Sagas

- **Choreography:** Services react to domain events published to a broker (`OrderCreated -> InventoryReserved -> PaymentFailed -> ReleaseInventory`). Great for simple 2–4 step flows, but becomes hard to trace or reason about when 15 services chain events ("event spaghetti").
- **Orchestration:** A dedicated **Saga Orchestrator** drives each step explicitly via commands/events, tracks workflow state durably, and triggers compensation steps in deterministic reverse order on failure. Much easier to monitor, debug, and evolve for complex workflows.

---

## 3. SDE2 Interview Follow-Up Questions & Answers

**Q1. Why is Two-Phase Commit (2PC) considered a "blocking" protocol?**
After participants vote `YES` in Phase 1 (`PREPARE`), they must hold local locks and cannot unilaterally commit or abort until the coordinator sends the global decision. If the coordinator crashes right after sending `PREPARE` and before sending `COMMIT`, participants remain stuck in limbo holding locks until the coordinator recovers. (Three-Phase Commit attempts to reduce blocking windows, but still struggles under network partitions.)

**Q2. Why can't you always "undo" a Saga step with a naive rollback?**
In the real world, some external side effects cannot be cleanly rewound—for example, an email or SMS was already sent, or a third-party bank payout settled. Compensating actions must model **business semantic reversals** (e.g., sending a cancellation notice or issuing a separate credit/refund ledger entry rather than deleting history).

**Q3. Why must every Saga forward step and compensating step be idempotent?**
Because network timeouts and at-least-once message retries can deliver `ReserveSeat` or `RefundCard` twice. Making every step idempotent (keyed by `sagaId + stepName`) guarantees duplicate retries never double-deduct inventory or double-refund money.

**Q4. What is the "Outbox Pattern," and how does it keep local DB commits and Saga events in sync?**
Instead of updating the DB and publishing a Kafka/queue event in two non-atomic steps (risking a crash in between), the service inserts both the domain row and an `outbox_event` row inside **one local ACID transaction**, and a relay/CDC publisher reads committed outbox rows and pushes them to the event bus.

---

## 5. Quick Revision Sheet

| Concept | One-Line Summary |
| :--- | :--- |
| **2PC** | `Prepare` + `Commit/Abort` across participants; atomic but **blocking** on coordinator crash |
| **Saga** | Sequence of local ACID steps + **compensating actions** on downstream failure |
| **Choreography vs. Orchestration** | Event-driven chain vs. central workflow coordinator commanding steps |
| **Idempotent Compensations** | Compensations must be safe to retry under duplicate message delivery |

<!-- HLD_CODE_TAB -->

# C++ Saga Orchestrator with Compensating Rollback & Idempotency — SDE2 LLD Implementation

We'll implement a clean **Orchestrated Saga Execution Engine** in C++17 demonstrating:
1. **Sequential Forward Steps** where each step executes its action and records a compensation handler
2. **Automatic Reverse-Order Compensation** when a downstream step fails (rolling back only steps that already succeeded, skipping the failed step itself)
3. **Idempotent Step Execution** (`sagaId + stepName`) so replaying/retrying an already-executed step does not duplicate side effects

---

## 1. Design

```text
SagaOrchestrator
 ├── Steps: [Step1(ReserveSeat), Step2(ChargeCard), Step3(BookTransfer)]
 ├── executeSaga(sagaId, ctx):
 │     ├── Runs steps 0..k in order, pushing completed steps onto compensationStack
 │     └── If step i fails -> pops & runs compensations in LIFO (reverse) order
 └── Step guards deduplicate repeated runs for the same sagaId + stepName
```

---

## 2. Complete C++17 Code (`saga_orchestrator.cpp`)

```cpp
#include <functional>
#include <iostream>
#include <string>
#include <unordered_set>
#include <vector>

using namespace std;

struct SagaStep {
    string name;
    function<bool()> forwardAction;
    function<void()> compensateAction;
};

class SagaOrchestrator {
private:
    unordered_set<string> completedForwardKeys;
    unordered_set<string> completedCompKeys;

public:
    bool execute(const string& sagaId, const vector<SagaStep>& steps) {
        vector<size_t> completedIndices;

        for (size_t i = 0; i < steps.size(); ++i) {
            const auto& step = steps[i];
            string idemKey = sagaId + ":" + step.name;

            if (completedForwardKeys.count(idemKey)) {
                cout << "[Saga " << sagaId << "] Step '" << step.name
                     << "' already completed (idempotent skip)\n";
                completedIndices.push_back(i);
                continue;
            }

            cout << "[Saga " << sagaId << "] Executing forward step: " << step.name << "\n";
            bool ok = step.forwardAction();
            if (!ok) {
                cout << "[Saga " << sagaId << "] FAILED at step: " << step.name
                     << " -> starting reverse compensations\n";
                rollback(sagaId, steps, completedIndices);
                return false;
            }

            completedForwardKeys.insert(idemKey);
            completedIndices.push_back(i);
        }

        cout << "[Saga " << sagaId << "] COMMITTED all " << steps.size() << " steps!\n";
        return true;
    }

private:
    void rollback(const string& sagaId, const vector<SagaStep>& steps,
                  const vector<size_t>& completedIndices) {
        for (auto it = completedIndices.rbegin(); it != completedIndices.rend(); ++it) {
            const auto& step = steps[*it];
            string compKey = sagaId + ":COMP:" + step.name;
            if (!step.compensateAction) continue;

            if (completedCompKeys.count(compKey)) {
                cout << "  [Compensate skip] '" << step.name << "' already compensated\n";
                continue;
            }

            cout << "  [Compensating] Reverting step: " << step.name << "\n";
            step.compensateAction();
            completedCompKeys.insert(compKey);
        }
        cout << "[Saga " << sagaId << "] ABORTED & compensated cleanly.\n";
    }
};

int main() {
    SagaOrchestrator orchestrator;

    bool seatReserved = false;
    int walletBalance = 1000;

    vector<SagaStep> bookingSaga = {
        SagaStep{
            "ReserveFlightSeat",
            [&]() { seatReserved = true; return true; },
            [&]() { seatReserved = false; }
        },
        SagaStep{
            "DebitWallet600",
            [&]() {
                if (walletBalance < 600) return false;
                walletBalance -= 600;
                return true;
            },
            [&]() { walletBalance += 600; }
        },
        SagaStep{
            "BookAirportCab",
            [&]() { return false; } // Simulated failure!
            ,
            [&]() {}
        }
    };

    orchestrator.execute("SAGA-101", bookingSaga);
    cout << "Post-rollback state -> seatReserved=" << seatReserved
         << ", walletBalance=" << walletBalance << "\n\n";

    // Re-running same sagaId demonstrates idempotent forward skip
    orchestrator.execute("SAGA-101", {bookingSaga[0]});
    return 0;
}
```

---

## 3. Compile and Run

```bash
g++ -std=c++17 saga_orchestrator.cpp -o saga_orchestrator
./saga_orchestrator
```

---

## 4. Key C++ & SDE2 Walkthrough

- **LIFO Compensation Order (`completedIndices.rbegin()`):** Reverts `DebitWallet600` first (`walletBalance` restored from `400` to `1000`), then `ReserveFlightSeat` (`seatReserved` reset to `false`), without invoking compensation for `BookAirportCab` which failed.
- **Idempotency Keys (`completedForwardKeys` / `completedCompKeys`):** Prevents duplicate side effects when retrying or replaying steps after transient network failures.
Topic 27: Service Discovery & Heartbeats
