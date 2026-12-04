---
title: "Zero-Downtime Rollouts in Deployment & Ops — From Basics to Practical Usage"
order: 705
subsection: "Area 07: Deployment and Operations"
tags: [ai-roadmap, deployment, area-07, concept-05]
---

# Zero-Downtime Rollouts in Deployment & Ops — From Basics to Practical Usage

**Zero-downtime rollouts** update an application, service, or model/workflow deployment **without dropping active user requests, breaking streaming connections abruptly, or taking the service offline**—by keeping healthy old instances serving while new instances start and pass readiness checks, draining in-flight work cleanly on shutdown, and maintaining backward-compatible configs/schemas across versions.

Users interacting with chat UIs, APIs, or async pipelines expect continuous availability during routine deployments—not connection resets, `502`/`503` bursts, or mid-stream drops every time code or config ships.

## 1. Real-world example: Deploying a new API/worker version during active traffic
Suppose users are actively sending prompts and streaming responses while you deploy a new version of your backend:
* **Downtime-prone rollout:** Stops all old instances at once before new instances are ready, or kills an old instance mid-stream with zero grace period—causing `502`/`503` errors and abruptly cut-off streams.
* **Zero-downtime rollout:**
  1. Starts new instances and waits until their **readiness probe** confirms they are initialized and healthy *before* shifting traffic to them or terminating old instances.
  2. When retiring an old instance, stops sending new requests to it, gives active requests/streams a **graceful drain window (`terminationGracePeriodSeconds`)**, and keeps schemas/configs backward-compatible during mixed-version overlap.

## 2. Why AI workloads need extra care for zero-downtime rollouts
* **Longer startup & warmup:** AI services/workers may load models, clients, or caches during startup—readiness checks must wait until initialization is actually complete before receiving traffic.
* **Streaming & long-running requests:** Chat streams and multi-step requests stay open longer than quick CRUD calls—abruptly killing a container mid-stream causes visible user errors, so clean draining and client/stream handling matter.

## 3. Practical rules for zero-downtime rollouts
1. **Gate traffic on true readiness, not just process start:** Only route traffic to a new instance once its readiness endpoint/check verifies required dependencies and readiness.
2. **Drain in-flight requests/streams gracefully on shutdown:** Handle `SIGTERM` cleanly, stop accepting new requests on draining instances, allow active requests/streams to finish within a reasonable grace period, and set sensible rollout surge/unavailable settings.
3. **Keep schemas, queues & state backward-compatible during overlap:** During rolling or canary transitions, old and new versions can run side by side—avoid breaking message/state/API schemas in a way that crashes whichever version is still draining or rolling forward.

## 4. Practical example: Mixed-version overlap during a rolling update
Suppose during a rolling update, `v1.4` is draining old requests while `v1.5` starts handling new requests:
* If `v1.5` immediately changes a shared queue payload or database column in a non-backward-compatible way while `v1.4` is still finishing active jobs, errors can occur during the transition.
* Backward-compatible changes (expand-then-contract) keep mixed-version overlap smooth.

## 5. Zero-Downtime Rollouts in Containerization, Orchestration, Canary & Health Checks
* **Pairs with `Containerization with Docker` (`07-01`), `Container Orchestration` (`07-02`), `Canary Deployments` (`07-04`), and `Health Checks` (`07-06`):** Zero-downtime rollouts rely on accurate readiness probes, graceful `SIGTERM` draining, and compatible changes.

## 6. Practical: Graceful `SIGTERM` shutdown & drain coordinator in Python
```python
import signal
import threading
import time

class GracefulDrainController:
    def __init__(self, drain_timeout_sec: float = 10.0):
        self.drain_timeout_sec = drain_timeout_sec
        self._accepting_new = True
        self._inflight = 0
        self._lock = threading.Lock()
        self._drained_event = threading.Event()
        self._drained_event.set()

    def request_shutdown(self) -> None:
        with self._lock:
            self._accepting_new = False
            if self._inflight == 0:
                self._drained_event.set()

    def try_start_request(self) -> bool:
        with self._lock:
            if not self._accepting_new:
                return False
            self._inflight += 1
            self._drained_event.clear()
            return True

    def finish_request(self) -> None:
        with self._lock:
            self._inflight = max(0, self._inflight - 1)
            if self._inflight == 0:
                self._drained_event.set()

    def wait_for_drain(self) -> bool:
        return self._drained_event.wait(timeout=self.drain_timeout_sec)

drain = GracefulDrainController(drain_timeout_sec=2.0)
assert drain.try_start_request() is True
drain.request_shutdown()
assert drain.try_start_request() is False  # Rejects/drains new work once shutting down
drain.finish_request()
print("Drained cleanly:", drain.wait_for_drain())
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Setting `replicas: 2` automatically guarantees zero-downtime rollouts | You also need accurate readiness probes, graceful shutdown/draining, sufficient capacity during rollout, and backward-compatible changes |
| Process startup (`PID` running) equals being ready to serve traffic | AI services/workers may still be warming up dependencies or models—gate traffic on readiness checks |
| Breaking schema changes during a rolling update are fine if the deploy finishes in 2 minutes | Even a 2-minute mixed-version window can fail in-flight or queued work if schemas/contracts aren't backward-compatible |
| Zero-downtime rollout means a buggy release can't cause quality/latency regressions | Zero-downtime prevents *availability/connection drops* during deploys—pair it with evals, health checks, and canary/rollback for quality/latency safety |

## 8. SDE2 / AI engineering interview questions
* **Q1. How do you achieve zero-downtime rollouts for an AI API or worker service?** Keep existing healthy instances serving while starting new instances; gate traffic on accurate readiness checks so unready instances don't receive requests; handle `SIGTERM` to stop taking new work and drain active requests/streams within a grace period; maintain backward compatibility across overlapping versions; and keep fast rollback available.
* **Q2. Why is graceful draining especially important when streaming responses or running longer AI tasks?** Streaming connections and multi-step requests stay open over time—abruptly terminating a container before draining can cut off active streams or interrupt in-progress work, whereas draining lets active work finish cleanly while routing new requests to ready instances.
* **Q3. What role do backward-compatible schemas and contracts play during rolling deployments?** During a rollout, old and new versions can run concurrently—keeping API payloads, queue messages, and persisted state backward-compatible (e.g., additive/expand-then-contract changes) avoids errors while instances transition.
* **Q4. How do zero-downtime rollouts and rollback readiness work together?** Zero-downtime ensures healthy replacement during normal updates, while fast rollback ensures that if a newly rolled-out version exhibits latency, error, cost, or quality issues, you can revert cleanly without taking the service down.

## 9. Test your understanding
1. What are two key ingredients of a zero-downtime rollout? *(Gating traffic on readiness checks before shifting load, and draining in-flight requests/streams gracefully on shutdown while keeping versions compatible.)*
2. Why shouldn't traffic be routed to a new instance the millisecond its container process starts? *(Because initialization/warmup may still be in progress, causing early errors or slow first requests.)*
3. What happens once a draining instance receives `SIGTERM`? *(It stops accepting new requests/work and finishes active in-flight work within the grace period before exiting.)*
4. Does zero-downtime rollout protect against a bad prompt or model quality regression? *(No—availability during deploy is different from output quality/latency, so pair rollouts with evals, monitoring, and fast rollback.)*

**Key mental model:** Achieve zero-downtime rollouts by keeping healthy capacity active, gating traffic on true readiness, draining in-flight work on `SIGTERM`, and keeping changes backward-compatible.
Reply next for the next 5 guides of Area 07 (07-06 Health Checks through 07-10 Incident Response), or tell me which concept or area you want next.
