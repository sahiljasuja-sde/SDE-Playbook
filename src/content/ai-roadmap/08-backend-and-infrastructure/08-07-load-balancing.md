---
title: "Load Balancing in Backend & Infrastructure — From Basics to Practical Usage"
order: 807
subsection: "Area 08: Backend and Infrastructure"
tags: [ai-roadmap, backend, area-08, concept-07]
---

# Load Balancing in Backend & Infrastructure — From Basics to Practical Usage

**Load balancing** distributes incoming client requests, streams, or traffic across **multiple healthy backend instances, pods, or upstream endpoints**—preventing any single instance from becoming overloaded, **improving availability and throughput**, **routing traffic away from unhealthy/unready instances** (via health checks), and supporting **canary/weighted traffic splitting** during rollouts or experiments.

In AI systems, load balancing sits at both the **edge/API tier** (distributing incoming chat/RAG/agent HTTP & streaming requests across healthy app replicas) and **downstream service/model tiers** (distributing requests across healthy inference/worker/service instances).

## 1. Real-world example: Distributing traffic across healthy AI API replicas
Suppose you run `4` replicas of your AI API behind a load balancer:
* **Without load balancing (or routing to a single node):** One instance takes all requests and hits CPU/memory/connection limits or fails while other replicas sit idle.
* **With load balancing:**
  1. Spreads incoming requests across healthy, ready replicas using an appropriate strategy (such as round-robin, least-connections / concurrency-aware routing, or weighted routing).
  2. Stops sending new traffic to instances that fail readiness checks or are draining (`07-05`, `07-06`).
  3. Supports **weighted traffic splitting** (e.g., `95%` baseline / `5%` canary) during progressive rollouts (`07-04`).

## 2. Why load balancing AI traffic has a few extra considerations
* **Request durations & streaming vary widely:** Some AI requests finish in `200ms`, while long completions or token streams stay open for several seconds—so least-connections / concurrency-aware balancing often distributes active load more evenly than blind round-robin when request durations vary.
* **Readiness matters before routing:** A load balancer should only route traffic to instances that pass readiness checks—never to pods still warming up or already draining.

## 3. Practical rules for load balancing in AI infrastructure
1. **Pair load balancing with accurate readiness checks & graceful draining:** Only send new traffic to ready instances, and stop sending new traffic to instances that are shutting down/draining.
2. **Account for variable request/stream duration & timeouts:** Configure proxy/load-balancer timeouts generously enough for valid streaming/AI requests (while still bounding hung connections) so the load balancer doesn't cut off legitimate streams prematurely.
3. **Use weighted routing cleanly for canary/rollout splits:** Keep traffic-weight configuration clear and reversible when shifting percentages between versions.

## 4. Practical example: Load balancer timeout shorter than a valid stream/request
Suppose a valid AI request or stream normally takes `8 seconds`, and the load balancer/reverse proxy has a `5-second` idle/read timeout:
* The load balancer drops connections at `5 seconds`, returning `502`/`504` to users even when the backend is healthy!
* Aligning proxy/load-balancer timeouts with expected request/stream behavior prevents premature connection resets.

## 5. Load Balancing in Autoscaling, Health Checks & Canary Deployments
* **Pairs with `Autoscaling` (`07-03`), `Health Checks` (`07-06`), `Canary Deployments` (`07-04`), and `Zero-Downtime Rollouts` (`07-05`):** Distributes traffic cleanly as replicas scale, warm up, drain, or roll forward.

## 6. Practical: Least-connections / weighted load balancer selector in Python
```python
from dataclasses import dataclass

@dataclass
class BackendInstance:
    instance_id: str
    ready: bool
    active_connections: int
    weight: float = 1.0

def select_backend_least_load(instances: list[BackendInstance]) -> BackendInstance | None:
    ready_pool = [inst for inst in instances if inst.ready and inst.weight > 0]
    if not ready_pool:
        return None
    # Effective load per unit capacity: active_connections / weight
    return min(ready_pool, key=lambda inst: (inst.active_connections / inst.weight, inst.active_connections))

pool = [
    BackendInstance("pod-1", ready=True, active_connections=12, weight=1.0),
    BackendInstance("pod-2", ready=True, active_connections=3, weight=1.0),
    BackendInstance("pod-3", ready=False, active_connections=0, weight=1.0),  # Not ready
    BackendInstance("pod-4", ready=True, active_connections=6, weight=2.0),   # load/weight = 3.0
]

chosen = select_backend_least_load(pool)
print("Selected instance:", chosen.instance_id if chosen else None)
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| A load balancer makes a single slow or rate-limited LLM call run faster by itself | Load balancing spreads requests across instances/endpoints and improves availability/throughput—it doesn't speed up a single model call's generation speed |
| Round-robin is always optimal when request durations vary widely | When some requests/streams take much longer than others, concurrency/least-load aware routing often balances active work more evenly |
| Load balancers automatically know an instance is warming up unless readiness probes reflect it | Tie load-balancer target health to accurate `/health/ready` checks so unready instances don't get traffic |
| Proxy/load-balancer timeouts don't affect streaming AI endpoints | Mismatched proxy timeouts can drop active streams or return `502`/`504` prematurely—tune timeouts intentionally |

## 8. SDE2 / AI engineering interview questions
* **Q1. What role does load balancing play in an AI backend architecture?** It distributes incoming traffic and streams across multiple healthy instances/endpoints, routes traffic away from unready or failing targets using health checks, supports horizontal scaling and weighted/canary rollouts, and prevents single-instance bottlenecks.
* **Q2. Why is concurrency/least-load awareness helpful when load balancing AI or streaming traffic?** Because AI requests and token streams have uneven durations—a pod holding several long-running streams can be busier than a pod handling short requests even if both received the same request count.
* **Q3. How do load balancers, readiness probes, and graceful shutdown work together during deployments?** Readiness probes mark new instances eligible only after startup/warmup finishes and mark draining instances unready when `SIGTERM` arrives—so the load balancer directs new traffic to ready instances while active requests on draining instances finish cleanly.
* **Q4. What operational pitfalls occur when load-balancer timeouts aren't aligned with AI request/stream durations?** Load balancers or reverse proxies can time out and close connections mid-stream or before a valid request completes—causing spurious `502`/`504` or stream-disconnect errors for users.

## 9. Test your understanding
1. What are two main jobs of a load balancer in a multi-instance service? *(Distributing traffic across healthy instances and routing around unhealthy/unready instances.)*
2. Why might concurrency/least-load routing be useful when request or stream durations vary? *(Because equal request counts don't always mean equal active workload when some requests/streams stay open longer.)*
3. Why should unready instances not receive traffic from the load balancer? *(Because they may still be starting up/warming up or draining during shutdown.)*
4. What can happen if a proxy/load-balancer timeout is shorter than normal streaming/request durations? *(Valid requests or streams can be cut off prematurely with timeout/gateway errors.)*

**Key mental model:** Load-balance across ready instances with concurrency/timeout awareness—pairing health probes, graceful draining, and weighted routing for resilient traffic distribution.
