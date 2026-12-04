---
title: "Q39: Design a Workflow Orchestration Engine (Temporal / Airflow)"
order: 1339
subsection: "HLD Examples - Global Systems and Resilience"
tags: [hld, system-design, example, q39]
---

# Q39: Design a Workflow Orchestration Engine (Temporal / Airflow) — Comprehensive SDE2 HLD Interview Guide

## 1. Problem Overview & Interview Positioning
A durable workflow orchestration engine executes multi-step business workflows (e.g., user onboarding, order fulfillment, payment/inventory sagas with retries, timers, signals, and compensation) such that **workflow progress survives worker crashes, restarts, and network blips automatically**—using **event sourcing (append-only workflow history)**, **deterministic replay**, **task queues/matchers**, and **versioned workflow definitions**.

In Tier-1 interviews (Uber, Databricks, Airbnb), Q39 tests **event sourcing & deterministic replay for crash recovery**, **workflow state vs. side-effecting activity separation (idempotency)**, **task queues & worker polling/leases**, and **safe workflow code evolution/versioning during rolling deployments**.

---

## 2. Clarifying Questions to Ask First
Before designing history logs and replay workers, clarify execution and durability semantics:
1. **Workflow vs. Activity Split:** Are orchestration/branching/timer decisions deterministic workflow code while external side effects (payments, emails, API calls) run as **Activities** with configurable retry policies?
2. **Durability & Crash Recovery:** If a worker executing step 7 of a 10-step workflow dies mid-flight, must it resume cleanly without re-running completed side effects?
3. **Workflow Evolution:** How are running in-flight workflows handled when engineers deploy updated workflow code?
4. **Scale:** How many concurrent workflow executions, state transitions/sec, and scheduled timers/retries do we support?

---

## 3. Capacity Estimation & Back-of-the-Envelope Math
Suppose a workflow platform runs `5M` active workflows/day averaging `15` history events per workflow (`75M` history events/day, `~868` avg events/sec, `~5,000` peak events/sec):
- **History Event Growth:** At `~500 bytes` per serialized history event, `75M` events/day $\approx 37.5\text{ GB/day}$ (`~13.7 TB/year`) in a partitioned durable store keyed by `(workflow_run_id, event_id)`—making sequential history reads for a single workflow fast and localized.
- **Worker Decoupling Benefit:** Because task queues decouple workflow/activity tasks from specific worker instances, if `20%` of workers crash during a deployment, remaining workers pull pending tasks from queues and replay/continue executions without losing durable state.

---

## 4. API Design & Data Model

### Workflow & Task Queue APIs
- **Start Workflow:** `POST /v1/workflows/{workflow_type}/start` (`{"workflow_id": "order_501", "input": {...}, "idempotency_key": "..."}`) $\rightarrow$ `202 Accepted` (`{"run_id": "run_9981"}`).
- **Poll Task / Complete Task:** `POST /v1/tasks/poll` (`{"queue": "order-activities", "worker_id": "w_12"}`) and `POST /v1/tasks/{task_token}/complete` (or `/fail`).

### Core Event-Sourced & Task Models
- **Workflow Execution State:** `workflow_id`, `run_id`, `status` (`RUNNING`, `COMPLETED`, `FAILED`, `COMPENSATING`), `workflow_version`, `next_event_id`.
- **History Event Log (`workflow_history_events`):** `(run_id, event_seq)` (`PK`), `event_type` (`WORKFLOW_STARTED`, `ACTIVITY_SCHEDULED`, `ACTIVITY_COMPLETED`, `ACTIVITY_FAILED`, `TIMER_FIRED`, `WORKFLOW_COMPLETED`), `payload`, `ts_ms`.
- **Pending Task Queue Entry:** `task_queue`, `task_type` (`WORKFLOW_TASK` | `ACTIVITY_TASK`), `run_id`, `event_seq`, `lease_deadline_ms`.

---

## 5. High-Level Architecture & Real-World Engineering Examples

```text
[Client / App] --(Start Workflow)--> [Workflow Service + History Store (Event Log)]
                                            |
                         +------------------+------------------+
                         v                                     v
                [Workflow Task Queue]                 [Activity Task Queue]
                         |                                     |
                         v                                     v
              [Workflow Worker (Replay)]            [Activity Worker (Side Effects)]
               - Replays history events              - Calls external APIs / DBs
               - Emits next commands/timers          - Retries with backoff + idempotency
```

### Real-World Examples & Industry Patterns
- **Event Sourcing + Deterministic Replay (Temporal style):** Instead of mutating a single fragile in-memory variable, every state change is appended to an immutable **history event log**. When a worker crashes and another picks up the workflow task, it **replays** prior events to rebuild local control-flow state—using recorded event results for already-completed activities rather than re-executing them from scratch.
- **Workflow Versioning / Patching:** Because replay re-executes workflow code against historical events, changing `if (x > 10)` to `if (x > 5)` without versioning could cause a replay divergence on an in-flight run; explicit version markers keep old runs on their original branch while new runs take the updated path.

---

## 6. How to Answer Theoretically in an Interview (Model Script)
1. **Persist Progress via Event Sourcing & Replay:** *"I'll record every workflow transition and activity result in an append-only history log so a crashed worker can replay history and resume right where it left off."*
2. **Isolate Side Effects in Retriable Activities:** *"Workflow code stays deterministic for replay, while external calls run as Activities with retry policies, timeouts, and idempotency keys."*
3. **Coordinate via Task Queues & Version Guards:** *"Workers pull tasks from durable queues with leases, and workflow definitions use explicit version gates so rolling deploys don't break in-flight replays."*

---

## 7. Deep-Dive Follow-Up Topics & Detailed Explanations

### Follow-Up 1: How do you resume a complex 10-step workflow at step 7 when the host server crashes mid-execution?
The workflow's append-only **history event log** already contains the recorded completion events for steps 1–6. When another worker pulls the next workflow task for `run_id`, it replays the history events from the beginning deterministically—feeding recorded outputs into steps 1–6 without re-invoking those completed activities—and proceeds to schedule/execute step 7.

### Follow-Up 2: How do you handle non-deterministic code changes in a workflow definition during rolling deployments?
Wrap changed branches in **explicit version checks** (`getVersion("payment-v2", minVer=1, maxVer=2)`) recorded in history so running executions that started on `v1` continue taking the `v1` path during replay, while newly started executions take `v2`.

### Follow-Up 3: Why must Activity functions be idempotent even when orchestrated by a workflow engine?
Network timeouts or worker crashes can happen after an external side effect (like charging a card or sending an email) succeeds on the downstream service but before the completion ack is recorded—so retries may invoke the activity again, and idempotency prevents duplicate side effects.

<!-- HLD_CODE_TAB -->

# Q39: C++17 LLD Implementation & Interview Follow-Ups — Workflow Orchestration Engine

## 1. LLD Design Overview
This C++17 implementation models a core **Event-Sourced Workflow Engine with Deterministic History Replay, Activity Task Dispatch/Retries, Saga Compensation & Workflow Versioning** with:
- **Append-Only History Log (`HistoryEvent`)** recording `WORKFLOW_STARTED`, `STEP_COMPLETED`, `STEP_FAILED`, `COMPENSATION_COMPLETED`, and `WORKFLOW_COMPLETED`.
- **Crash Replay & Resume (`resumeAfterCrash`)** replaying completed step outputs from history so already-finished steps aren't re-executed, retrying failed steps up to `maxRetries`, and running compensating undo steps if a required step fails permanently.

---

## 2. Complete C++17 Code (`workflow_orchestrator_lld.cpp`)

```cpp
#include <iostream>
#include <mutex>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

enum class EventType {
    WORKFLOW_STARTED,
    STEP_COMPLETED,
    STEP_FAILED,
    COMPENSATION_RAN,
    WORKFLOW_COMPLETED,
    WORKFLOW_COMPENSATED
};

struct HistoryEvent {
    size_t seq;
    EventType type;
    string stepName;
    string detail;
};

struct WorkflowStepSpec {
    string stepName;
    string compensationName;
    int maxRetries = 2;
};

struct WorkflowInstance {
    string runId;
    int workflowVersion = 1;
    vector<WorkflowStepSpec> steps;
    vector<HistoryEvent> history;
    bool finished = false;
    bool compensated = false;
};

class WorkflowOrchestratorEngine {
private:
    mutable mutex mtx;
    unordered_map<string, WorkflowInstance> runs;

    void appendEventLocked(WorkflowInstance& wf, EventType t,
                           const string& step, const string& detail) {
        size_t nextSeq = wf.history.size() + 1;
        wf.history.push_back(HistoryEvent{nextSeq, t, step, detail});
    }

public:
    string startWorkflow(const string& runId,
                         int version,
                         const vector<WorkflowStepSpec>& steps) {
        lock_guard<mutex> lk(mtx);
        WorkflowInstance wf;
        wf.runId = runId;
        wf.workflowVersion = version;
        wf.steps = steps;
        appendEventLocked(wf, EventType::WORKFLOW_STARTED, "", "v=" + to_string(version));
        runs[runId] = move(wf);
        return runId;
    }

    // Executes/replays workflow; stepExecutor(stepName, attempt) returns true on success
    template <typename StepFn, typename CompFn>
    string driveWorkflow(const string& runId,
                         StepFn&& stepExecutor,
                         CompFn&& compExecutor,
                         size_t* outExecutedStepCalls = nullptr) {
        lock_guard<mutex> lk(mtx);
        auto it = runs.find(runId);
        if (it == runs.end()) return "NOT_FOUND";
        WorkflowInstance& wf = it->second;
        if (wf.finished || wf.compensated) {
            return wf.finished ? "COMPLETED" : "COMPENSATED";
        }

        // Rebuild set of already-completed step names from history (deterministic replay!)
        unordered_map<string, string> completedOutputs;
        vector<string> completedOrder;
        for (const auto& ev : wf.history) {
            if (ev.type == EventType::STEP_COMPLETED) {
                if (!completedOutputs.count(ev.stepName)) {
                    completedOrder.push_back(ev.stepName);
                }
                completedOutputs[ev.stepName] = ev.detail;
            }
        }

        size_t actualCalls = 0;
        for (const auto& sp : wf.steps) {
            if (completedOutputs.count(sp.stepName)) {
                // Already completed in prior execution -> reuse recorded output without re-running!
                continue;
            }

            bool ok = false;
            for (int attempt = 1; attempt <= sp.maxRetries + 1; ++attempt) {
                ++actualCalls;
                if (stepExecutor(sp.stepName, attempt)) {
                    appendEventLocked(wf, EventType::STEP_COMPLETED, sp.stepName,
                                      "output_from_attempt_" + to_string(attempt));
                    completedOutputs[sp.stepName] = "ok";
                    completedOrder.push_back(sp.stepName);
                    ok = true;
                    break;
                } else {
                    appendEventLocked(wf, EventType::STEP_FAILED, sp.stepName,
                                      "failed_attempt_" + to_string(attempt));
                }
            }

            if (!ok) {
                // Saga compensation in reverse order of completed steps
                for (auto rit = completedOrder.rbegin(); rit != completedOrder.rend(); ++rit) {
                    for (const auto& prevSpec : wf.steps) {
                        if (prevSpec.stepName == *rit && !prevSpec.compensationName.empty()) {
                            compExecutor(prevSpec.compensationName);
                            appendEventLocked(wf, EventType::COMPENSATION_RAN,
                                              prevSpec.compensationName, "rolled_back");
                        }
                    }
                }
                appendEventLocked(wf, EventType::WORKFLOW_COMPENSATED, "", "saga_rollback_done");
                wf.compensated = true;
                if (outExecutedStepCalls) *outExecutedStepCalls = actualCalls;
                return "COMPENSATED";
            }
        }

        appendEventLocked(wf, EventType::WORKFLOW_COMPLETED, "", "all_steps_done");
        wf.finished = true;
        if (outExecutedStepCalls) *outExecutedStepCalls = actualCalls;
        return "COMPLETED";
    }

    size_t historySize(const string& runId) const {
        lock_guard<mutex> lk(mtx);
        return runs.at(runId).history.size();
    }
};

int main() {
    WorkflowOrchestratorEngine orch;
    vector<WorkflowStepSpec> sagaSteps = {
        WorkflowStepSpec{"reserve_inventory", "release_inventory", /*maxRetries=*/1},
        WorkflowStepSpec{"charge_payment", "refund_payment", /*maxRetries=*/2},
        WorkflowStepSpec{"ship_order", "cancel_shipment", /*maxRetries=*/1}
    };

    orch.startWorkflow("order_wf_1", /*version=*/2, sagaSteps);

    // Phase 1: reserve_inventory succeeds, charge_payment succeeds on attempt 2,
    // then worker crashes BEFORE ship_order finishes (simulated by failing ship_order permanently)
    bool failShipment = true;
    size_t calls1 = 0;
    string st1 = orch.driveWorkflow(
        "order_wf_1",
        [&](const string& step, int attempt) {
            if (step == "charge_payment" && attempt == 1) return false; // Transient failure -> retry succeeds
            if (step == "ship_order" && failShipment) return false;
            return true;
        },
        [&](const string& comp) {
            cout << "  [Compensation] running " << comp << "\n";
        },
        &calls1);
    cout << "Run 1 status=" << st1 << " | stepCalls=" << calls1
         << " | historyEvents=" << orch.historySize("order_wf_1") << "\n";

    // Phase 2: Another workflow (order_wf_2) completes all 3 steps cleanly
    orch.startWorkflow("order_wf_2", /*version=*/2, sagaSteps);
    size_t calls2 = 0;
    string st2 = orch.driveWorkflow(
        "order_wf_2",
        [&](const string&, int) { return true; },
        [&](const string&) {},
        &calls2);
    cout << "Run 2 status=" << st2 << " | stepCalls=" << calls2 << "\n";
    return 0;
}
```

---

## 3. Compile & Run
```bash
g++ -std=c++17 -pthread workflow_orchestrator_lld.cpp -o workflow_orchestrator_lld
./workflow_orchestrator_lld
```

---

## 4. Code Walkthrough & Follow-Up Questions

### Code Walkthrough
- **Replay Lookup (`completedOutputs`):** Scans `wf.history` for `STEP_COMPLETED` events so steps already finished in an earlier run are skipped rather than re-executed.
- **Reverse-Order Saga Compensation:** When a step exhausts `maxRetries`, iterates backwards through `completedOrder` and runs each completed step's `compensationName`.

### Implementation-Focused Follow-Ups
1. **Why run compensations in reverse order (`completedOrder.rbegin()` to `rend()`)?**
   - Undoing multi-step actions (e.g., undoing shipment/charge before releasing inventory hold) reverses side effects cleanly in LIFO order.
2. **Why record `STEP_FAILED` per attempt in `wf.history`?**
   - Preserves a complete execution audit trail for debugging retries, timeouts, and incident investigations.
3. **In a real distributed orchestrator, why must `wf.history` writes be durable before dispatching the next task?**
   - If a task is dispatched before its state transition is durably persisted and a crash occurs, a new worker wouldn't see the persisted state/task reliably.
