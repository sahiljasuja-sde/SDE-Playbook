---
title: "Health Checks in Deployment & Ops — From Basics to Practical Usage"
order: 706
subsection: "Area 07: Deployment and Operations"
tags: [ai-roadmap, deployment, area-07, concept-06]
---

# Health Checks in Deployment & Ops — From Basics to Practical Usage

**Health checks** are lightweight endpoints or probes (such as `/health/live`, `/health/ready`, or worker heartbeat checks) that let **load balancers, container orchestrators, and monitoring systems verify whether a service or worker is alive, initialized, and able to handle traffic or work**—routing requests away from unready instances and restarting genuinely stuck/unhealthy ones.

In AI systems, a process can be running yet unable to serve requests properly—for instance during model/index initialization, when a critical dependency is unreachable, or when a worker loop is wedged—making clear, fast health checks essential for reliability.

## 1. Real-world example: Distinguishing startup warmup from a deadlocked service
Suppose your AI API or RAG service has a `/health/ready` readiness check and a `/health/live` liveness check:
* **During startup (`t = 3s` of `15s` warmup):** The HTTP server process is already listening, so `/health/live` returns `200 OK`, while `/health/ready` returns `503 Service Unavailable` until required dependencies/models/caches are initialized—preventing premature traffic routing.
* **During normal operation:** Both `/health/live` and `/health/ready` return `200 OK` quickly (`< 20ms`), so load balancers route traffic normally.
* **If a critical dependency or event loop breaks:** Readiness fails so new traffic shifts to healthy instances; if the process itself is wedged/unresponsive past liveness thresholds, the orchestrator restarts it.

## 2. Why health checks need careful design in AI deployments
* **Avoid cascading failures in `/health/ready`:** If `/health/ready` makes slow external calls or fails every pod simultaneously during a brief upstream hiccup, orchestrators/load balancers can pull *all* pods out of rotation at once or cause restart storms.
* **Keep probes fast & lightweight:** Health probes run frequently—they should be fast, deterministic, and non-intrusive (not firing heavy LLM completions or expensive full-index scans on every probe).

## 3. Practical rules for health checks in AI services
1. **Separate liveness (`/health/live`) from readiness (`/health/ready`):** Keep liveness focused on whether the process/runtime itself is alive and responsive, and use readiness for whether the instance is ready to accept traffic/work.
2. **Keep checks fast & timeout-bounded:** Health endpoints should respond quickly with strict timeouts so probes don't time out under normal request load.
3. **Test probe behavior during startup, shutdown & dependency faults:** Verify that unready pods don't receive traffic before warmup finishes and draining pods stop taking new traffic cleanly on shutdown.

## 4. Practical example: Heavy check inside a frequent health probe
Suppose a load balancer calls `/health/ready` every `5 seconds` across `10` pods (`120` calls/minute), and each check triggers an expensive query or LLM call:
* That wastes compute/quota and adds latency jitter—keep health checks cheap, fast, and focused on local/critical readiness state.

## 5. Health Checks in Container Orchestration, Zero-Downtime Rollouts & Autoscaling
* **Pairs with `Container Orchestration` (`07-02`), `Autoscaling` (`07-03`), and `Zero-Downtime Rollouts` (`07-05`):** Accurate readiness and liveness probes make rolling updates, autoscaling, and traffic routing reliable.

## 6. Practical: Liveness and readiness check state machine in Python
```python
from dataclasses import dataclass

@dataclass
class ServiceHealthState:
    process_alive: bool = True
    startup_complete: bool = False
    draining: bool = False
    critical_store_connected: bool = False

    def liveness_probe(self) -> tuple[int, dict]:
        if self.process_alive:
            return 200, {"status": "alive"}
        return 500, {"status": "dead"}

    def readiness_probe(self) -> tuple[int, dict]:
        if not self.process_alive or self.draining:
            return 503, {"status": "not_ready", "reason": "draining_or_stopped"}
        if not self.startup_complete or not self.critical_store_connected:
            return 503, {"status": "not_ready", "reason": "initializing_or_dependency_unavailable"}
        return 200, {"status": "ready"}

state = ServiceHealthState(process_alive=True, startup_complete=False, critical_store_connected=False)
print("At startup:", state.liveness_probe(), state.readiness_probe())
state.startup_complete = True
state.critical_store_connected = True
print("When ready:", state.readiness_probe())
state.draining = True
print("When draining:", state.readiness_probe())
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Returning HTTP `200` on `/health` always means the AI service is ready to serve real requests | A server can be listening before warmup finishes or while draining—gate traffic on true readiness checks |
| Liveness and readiness should fail on the exact same transient condition | If transient dependency hiccups fail liveness, orchestrators can restart healthy containers unnecessarily—keep liveness focused on process health |
| Health probes should run full end-to-end LLM prompts to verify quality | Health probes should be fast, lightweight, and frequent—use dedicated synthetic/golden evals and monitoring for model quality |
| Health checks aren't needed for background workers | Background/async workers also benefit from heartbeat/health/readiness signals so stalled or dead workers are detected |

## 8. SDE2 / AI engineering interview questions
* **Q1. Why do AI services and orchestrators distinguish between liveness and readiness checks?** Liveness checks whether the container/process is alive and not deadlocked (triggering a restart if unhealthy), whereas readiness checks whether the instance is initialized and able to accept traffic/work (preventing routing to unready or draining pods). Separating them avoids premature restarts during warmup and prevents sending traffic to instances that aren't ready.
* **Q2. What risks arise if a readiness check depends on slow or fragile external calls?** Slow probes can time out and flap, and failing readiness across all instances simultaneously during an upstream blip can remove all healthy capacity from load balancers—so keep probes fast, timeout-bounded, and thoughtfully scoped.
* **Q3. How do health checks interact with zero-downtime rollouts and `SIGTERM` draining?** During a rollout, new instances only receive traffic once readiness passes, while old instances marked as draining/shutting down stop receiving new traffic via readiness/load-balancer removal while finishing in-flight requests.
* **Q4. How do health checks differ from AI quality and observability monitoring?** Health checks answer whether an instance is alive and ready to accept traffic/work right now, while observability (`04-06`) and evals (`04-11`) track `p95` latency/TTFT, error/429 rates, token cost, and output/retrieval quality over time.

## 9. Test your understanding
1. What is the difference between a **liveness** check and a **readiness** check? *(Liveness checks if the process is alive/unhung so it can be restarted if stuck; readiness checks if the instance is ready to accept traffic/work.)*
2. Why should health endpoints be fast and lightweight? *(Because they are polled frequently by orchestrators and load balancers—slow or expensive probes add overhead and risk probe timeouts.)*
3. What should `/health/ready` return while a pod is still warming up or draining on shutdown? *(A non-ready status such as `503` so new traffic isn't sent to it.)*
4. Do health checks replace evaluation suites and latency/quality telemetry? *(No—they check runtime liveness/readiness, not output quality or trend telemetry.)*

**Key mental model:** Keep health checks fast, lightweight, and split cleanly into liveness vs. readiness—so traffic routes only to ready instances and stuck processes recover cleanly.
