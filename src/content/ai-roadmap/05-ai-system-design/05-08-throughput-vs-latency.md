---
title: "Throughput vs. Latency in AI System Design — From Basics to Practical Usage"
order: 508
subsection: "Area 05: AI System Design"
tags: [ai-roadmap, system-design, area-05, concept-08]
---

# Throughput vs. Latency in AI System Design — From Basics to Practical Usage

In AI serving and system design, **throughput** measures how much work the system completes per unit of time (such as **requests per second** or **total tokens generated/processed per second** across the system), while **latency** measures how fast an **individual request** completes (such as **TTFT** or **end-to-end request time**).

Increasing batch sizes or packing more concurrent work onto hardware often boosts **total throughput**, but can **increase per-request latency** (due to queuing, larger batch compute per step, or memory contention)—creating a classic **throughput vs. latency trade-off** you must tune to your workload's SLA.

## 1. Real-world example: Interactive chat vs. offline bulk summarization
Suppose you operate an inference cluster with two workloads:
* **Interactive User Chat:** Users are waiting live on screen—tight **latency** (`TTFT` and `p95` response time) is critical; pushing batching too aggressively just to squeeze out extra throughput can make individual users wait noticeably longer.
* **Offline Document / Batch Processing:** `50,000` documents need summaries or embeddings overnight—nobody is waiting on a single interactive response, so higher **throughput** (larger batches, higher utilization, lower cost per token) matters far more than single-request latency.

## 2. Why throughput and latency pull against each other under load
* **Batching & concurrency:** Grouping multiple requests together improves GPU/compute utilization and raises system-wide token/request throughput, but adding more concurrent requests can increase queue wait time and per-step time—raising individual request latency if pushed past sweet-spot capacity.
* **Context length & output length:** Very long prompts or long outputs consume more compute and KV memory per request, reducing how many requests fit concurrently and affecting both latency and throughput.

## 3. How to balance throughput and latency in system design
1. **Define clear SLOs/SLAs by workload:** Set explicit latency targets (e.g., `p95 TTFT` / `p95 end-to-end`) for interactive paths and throughput/cost targets for async/batch paths.
2. **Separate or isolate interactive vs. batch traffic:** Don't let huge offline/background batch jobs starve or slow down real-time user traffic—route bulk jobs to async workers/batch queues (`05-14`, `05-15`).
3. **Load-test under realistic concurrency & token lengths:** Benchmark throughput and `p50`/`p95`/`p99` latency together—never tune batch size or concurrency in isolation without watching tail latency.

## 4. Practical example: Crossing the saturation knee
Suppose as concurrent requests rise from `4` $\rightarrow$ `16` $\rightarrow$ `64`:
* From `4` to `16` concurrent requests, total tokens/sec climbs sharply while `p95` latency stays acceptable.
* Past `64` concurrent requests, queuing and memory pressure cause `p95` latency to jump sharply while total throughput flattens or degrades.

Finding that operating point under realistic load keeps the system responsive without leaving hardware idle.

## 5. Throughput vs. Latency in Serving, Batching & Cost Optimization
* **Pairs with `Inference Serving with vLLM` (`05-09`), `Continuous Batching` (`05-10`), `Batch Inference` (`05-14`), and `Cost Optimization` (`05-20`):** Good serving engines and batching strategies push the throughput-latency frontier outward, while workload isolation protects interactive SLAs.

## 6. Practical: Simulate batch concurrency vs. throughput & p95 latency in Python
```python
import math

def percentile(values: list[float], pct: float) -> float:
    s = sorted(values)
    idx = max(0, min(len(s) - 1, math.ceil((pct / 100.0) * len(s)) - 1))
    return s[idx]

def simulate_concurrency_sweep(num_requests: int = 80, concurrencies: list[int] = [1, 4, 16, 32]) -> list[dict]:
    base_service_ms = 200.0
    per_extra_inflight_ms = 18.0
    results = []

    for c in concurrencies:
        # Simplified queue + contention model for illustration
        req_latencies = []
        for i in range(num_requests):
            queue_penalty = (i // c) * (base_service_ms / c) * 0.35
            contention_penalty = max(0, c - 1) * per_extra_inflight_ms
            req_latencies.append(base_service_ms + queue_penalty + contention_penalty)

        total_wall_ms = sum(req_latencies) / c
        throughput_rps = (num_requests / total_wall_ms) * 1000.0
        results.append(
            {
                "concurrency": c,
                "throughput_rps": round(throughput_rps, 2),
                "p50_latency_ms": round(percentile(req_latencies, 50), 1),
                "p95_latency_ms": round(percentile(req_latencies, 95), 1),
            }
        )
    return results

for row in simulate_concurrency_sweep():
    print(row)
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Higher throughput always means lower latency for every single request | Larger batches/higher concurrency can raise system throughput while increasing queue wait and per-request latency |
| Throughput and latency are the exact same metric | Throughput measures work completed per unit time across the system; latency measures time for an individual request |
| You should maximize batch size blindly for every workload | Interactive traffic needs latency SLAs protected; batch/offline traffic can favor higher throughput and lower unit cost |
| Testing with 1 sequential request predicts behavior under real concurrency | Always load-test under realistic concurrency and token lengths to see queuing and tail latency |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is the throughput vs. latency trade-off in AI inference and system design?** Throughput is total work completed per unit time (e.g., requests/sec or tokens/sec), while latency is the time an individual request takes (e.g., TTFT or total response time). Increasing batching or concurrency often increases overall throughput by utilizing hardware more fully, but can increase queuing and per-request latency if pushed past capacity limits.
* **Q2. How do interactive chat workloads and offline batch workloads differ in how they balance this trade-off?** Interactive workloads prioritize low latency (`p95` TTFT and response time) for real-time user experience, whereas offline/background jobs can tolerate higher per-item latency in exchange for higher throughput and lower cost per token.
* **Q3. How do you protect interactive latency when running heavy background or batch AI tasks?** Isolate or route bulk/non-urgent work to async queues/workers or separate capacity pools, enforce rate limits/budgets, and monitor `p95`/`p99` latency separately from batch throughput.
* **Q4. What metrics should you observe together during load testing?** Track system throughput (tokens/sec, requests/sec), latency percentiles (`p50`, `p95`, `p99` for TTFT and end-to-end time), error/timeout/rate-limit rates, and cost/utilization.

## 9. Test your understanding
1. What is the difference between throughput and latency? *(Throughput is work done per unit time across the system; latency is how long an individual request takes.)*
2. Why can pushing concurrency or batch size too high hurt `p95` latency? *(Queuing delays and per-step/memory contention can slow individual requests down.)*
3. Which workload typically tolerates higher latency in exchange for higher throughput: live chat or nightly bulk summarization? *(Nightly bulk summarization.)*
4. Why separate background/batch jobs from real-time interactive requests? *(To keep bulk workloads from slowing down interactive latency SLAs.)*

**Key mental model:** Throughput measures system-wide output rate while latency measures individual wait time—tune for your workload's SLA, separate interactive vs. batch work, and load-test under real concurrency.
