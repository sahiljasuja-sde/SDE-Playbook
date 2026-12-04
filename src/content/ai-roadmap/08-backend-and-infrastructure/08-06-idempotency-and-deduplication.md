---
title: "Idempotency & Deduplication in Backend & Infrastructure — From Basics to Practical Usage"
order: 806
subsection: "Area 08: Backend and Infrastructure"
tags: [ai-roadmap, backend, area-08, concept-06]
---

# Idempotency & Deduplication in Backend & Infrastructure — From Basics to Practical Usage

**Idempotency** ensures that **repeating the same operation or request multiple times (with the same idempotency/operation key) produces the same final state and outcome without duplicating side effects**, while **deduplication** **detects and filters out duplicate messages, jobs, events, or requests** before processing or executing them twice—protecting AI backends, queues, tools, and users against network retries, client double-clicks, queue redeliveries (`at-least-once` delivery), and worker crashes mid-flight.

In distributed and AI systems—where clients retry after timeouts, message queues deliver tasks at least once, and agents or background workers may re-run a step—lack of idempotency or deduplication can cause duplicate charges/refunds, duplicate external messages/tickets, double-appended records, or wasted duplicate model/ingestion work.

## 1. Real-world example: Preventing duplicate side effects on client/queue retries
Suppose a user clicks "Submit" twice (or a request times out at the client after the server already started or completed a mutating/expensive action, causing a retry):
* **Without idempotency / deduplication:** Two separate jobs or side effects execute—e.g., two support tickets or external notifications get sent, or a document gets ingested/appended twice.
* **With idempotency & deduplication:**
  1. Each mutating request or queued job carries a unique **idempotency / deduplication key** (e.g., client-supplied `Idempotency-Key` header or deterministic key derived from a business operation ID).
  2. The backend records key state (`in_progress` $\rightarrow$ `completed` with stored result/status) in durable/shared storage.
  3. A duplicate retry with the same key sees the existing record—returning the stored result if already completed, returning a clear conflict/in-progress status if still running, or skipping duplicate execution safely rather than re-running the side effect.

## 2. Why `at-least-once` queues and network timeouts make idempotency essential
* **Timeouts don't always mean "never executed":** A client or gateway can time out waiting for a response even when the backend or downstream tool already received and processed the request—so naive retries can double-execute non-idempotent actions.
* **Queues often deliver at least once:** Many async queues and worker systems guarantee *at-least-once* delivery rather than strict *exactly-once* execution—making consumer-side deduplication and idempotent handlers vital.

## 3. Practical rules for idempotency & deduplication
1. **Require or derive idempotency keys on mutating/side-effecting operations:** Use explicit idempotency keys for writes, external actions, billing/refunds, or job submissions, and check/store key state atomically.
2. **Handle `in_progress` vs. `completed` states cleanly:** If a duplicate arrives while the first attempt is still running, avoid racing two concurrent executions of the same side effect.
3. **Set appropriate key retention TTLs & test duplicate delivery:** Keep idempotency/dedup keys long enough to cover retry/redelivery windows, and write tests that send duplicate requests/messages to verify no duplicate side effects occur.

## 4. Practical example: Duplicate event/job in an async ingestion or agent pipeline
Suppose an async worker queue redelivers a document-indexing job after a transient ack timeout:
* A deduplicated/idempotent pipeline checks whether that `job_id` / `(doc_id, content_version)` was already processed cleanly—skipping redundant work or updating idempotently rather than duplicating chunks or records.

## 5. Idempotency & Deduplication in Async Job Pipelines, Retries & Human Approval
* **Pairs with `Async Job Pipelines` (`05-15`), `Timeouts, Retries & Circuit Breakers` (`08-05`), and `Human Approval for Actions` (`06-14`):** Makes retries, queue redeliveries, and gated actions safe to repeat without double side effects.

## 6. Practical: Idempotency key store handling `in_progress` & `completed` retries in Python
```python
from dataclasses import dataclass
import time

@dataclass
class IdempotencyRecord:
    status: str  # "in_progress" | "completed"
    created_at: float
    result: dict | None = None

class IdempotencyStore:
    def __init__(self, ttl_sec: float = 3600.0):
        self.ttl_sec = ttl_sec
        self._records: dict[str, IdempotencyRecord] = {}

    def execute_idempotent(self, key: str, action_fn, now: float | None = None) -> dict:
        t = time.monotonic() if now is None else now
        existing = self._records.get(key)
        if existing and (t - existing.created_at) <= self.ttl_sec:
            if existing.status == "completed":
                return {"deduplicated": True, "status": "completed", "result": existing.result}
            if existing.status == "in_progress":
                return {"deduplicated": True, "status": "in_progress", "result": None}

        self._records[key] = IdempotencyRecord(status="in_progress", created_at=t)
        try:
            res = action_fn()
            self._records[key] = IdempotencyRecord(status="completed", created_at=t, result=res)
            return {"deduplicated": False, "status": "completed", "result": res}
        except Exception:
            del self._records[key]
            raise

store = IdempotencyStore()
call_count = 0

def create_ticket():
    global call_count
    call_count += 1
    return {"ticket_id": "TCK-501", "execution_num": call_count}

first = store.execute_idempotent("idem-key-abc-123", create_ticket, now=10.0)
retry = store.execute_idempotent("idem-key-abc-123", create_ticket, now=11.0)
print("First execution:", first)
print("Duplicate retry:", retry)
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| "Idempotent" and "deduplication" mean the exact same thing | **Idempotency** means repeating the same operation produces the same result/state without extra side effects; **deduplication** filters out duplicate requests/messages/items before/during processing |
| Read-only queries are the main place where idempotency bugs hurt | Idempotency matters most on **mutating, external, financial, or state-changing operations** (and job/event processing) where duplicate execution has real consequences |
| A message queue automatically guarantees zero duplicate processing without app-level care | Many queues use *at-least-once* delivery—consumers should still be deduplicated or idempotent |
| Keeping idempotency keys for 2 seconds is always enough | Set retention windows long enough to cover client/network/queue retry windows safely |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is idempotency, and why is it critical when building APIs, queues, and agents with retries?** Idempotency means executing the same operation multiple times with the same key yields the same outcome and state without repeating side effects. It is critical because network timeouts, client retries, queue `at-least-once` redeliveries, and worker restarts can send the same request or task more than once—and without idempotency, retries can duplicate actions, records, or charges.
* **Q2. How do idempotency and deduplication complement each other in an async worker or event pipeline?** Deduplication drops or short-circuits duplicate messages/jobs early (e.g., via a seen key or `completed` record), while idempotent handlers ensure that even if a duplicate slips past or re-runs a step, the final state remains consistent with no duplicated side effects.
* **Q3. How should a system handle a retry that arrives while the original request with the same idempotency key is still `in_progress`?** Detect that the key is currently `in_progress` rather than starting a duplicate side effect in parallel—returning an in-progress/conflict response or waiting/polling as appropriate until completion, and removing/failing cleanly if the first attempt errored out before finishing.
* **Q4. Why is idempotency especially important when AI agents invoke external or mutating tools?** Because an agent loop or network retry may re-propose or re-send a tool call after a timeout or transient error—idempotency keys and checks prevent a retry from sending a duplicate message, creating duplicate records, or repeating a mutation.

## 9. Test your understanding
1. What does it mean for an operation to be **idempotent**? *(Repeating it with the same key/input produces the same state and outcome without duplicating side effects.)*
2. Why can duplicate requests or jobs happen even on healthy systems? *(Client/gateway timeouts followed by retries, double-clicks, worker crashes/restarts, or `at-least-once` queue redeliveries.)*
3. What is the difference between **deduplication** and **idempotency**? *(Deduplication filters/short-circuits duplicates; idempotency ensures repeated execution doesn't cause extra side effects or corrupt state.)*
4. Should mutating/side-effecting actions support idempotency keys or checks? *(Yes.)*

**Key mental model:** Design mutating actions and queue consumers to be idempotent and deduplicated—so retries and `at-least-once` deliveries never cause duplicate side effects.
