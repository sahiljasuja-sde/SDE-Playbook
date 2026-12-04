---
title: "Continuous Batching in AI System Design — From Basics to Practical Usage"
order: 510
subsection: "Area 05: AI System Design"
tags: [ai-roadmap, system-design, area-05, concept-10]
---

# Continuous Batching in AI System Design — From Basics to Practical Usage

**Continuous batching** (iteration-level / in-flight batching) schedules and advances requests in a batch **one generation step (token iteration) at a time**, allowing **finished requests to exit immediately** and **new waiting requests to join the active batch right away**—instead of forcing all requests in a static batch to wait until the longest sequence finishes or holding queued requests until a whole batch completes.

Because LLM token generation happens autoregressively step by step and different prompts/answers have very different lengths, continuous batching keeps hardware busy with much less idle padding or head-of-line waiting.

## 1. Real-world example: Short answers mixed with long answers
Suppose three requests are being generated concurrently:
* **Request A** needs a `15`-token answer.
* **Request B** needs a `400`-token answer.
* **Request C** arrives in the queue while A and B are generating.

* **Static batching:** If A and B are grouped in a static batch, Request A's compute slot sits tied up through all `400` steps until B finishes, and Request C may wait for the batch boundary.
* **Continuous batching:** After `15` steps, Request A finishes and frees its slot immediately—so Request C can enter and start generating tokens on the very next iteration while Request B continues.

## 2. Why continuous batching improves serving efficiency
* **Higher GPU utilization & throughput:** Eliminates idle capacity left behind when short sequences finish early in a batch.
* **Better responsiveness for waiting & short requests:** New requests don't have to sit behind a full static batch cycle before starting decode/prefill steps.

## 3. Practical limits & trade-offs of continuous batching
1. **GPU memory / KV cache still bounds active concurrency:** Even when slots free up dynamically, adding too many concurrent sequences can exhaust KV cache memory or increase per-step compute time—so concurrency/batch limits must still respect VRAM and latency SLOs.
2. **Latency vs. throughput still applies:** Packing too many requests at once can still raise per-token/per-request latency under heavy load—load-test at your target `p95` TTFT and total latency.

## 4. Practical example: Variable output lengths in real user traffic
In real applications, one user asks `"What is 2+2?"` (`10` tokens) while another asks `"Write a detailed migration checklist"` (`600` tokens):
* Continuous batching naturally handles this length variance far better than fixed static batches, improving overall tokens/sec without locking short requests behind multi-hundred-token runs.

## 5. Continuous Batching in Inference Serving with vLLM, PagedAttention & Throughput vs. Latency
* **Pairs with `Inference Serving with vLLM` (`05-09`), `PagedAttention` (`05-11`), and `Throughput vs. Latency` (`05-08`):** Continuous batching schedules active requests across iterations, while PagedAttention manages KV cache blocks cleanly as active sequences come and go.

## 6. Practical: Simulate continuous vs. static batch slot utilization in Python
```python
def simulate_slot_utilization(lengths: list[int], slots: int = 2) -> dict:
    # Static batching: each batch of size `slots` runs until the max length in that batch
    static_steps = 0
    static_useful_tokens = sum(lengths)
    for i in range(0, len(lengths), slots):
        batch = lengths[i : i + slots]
        static_steps += max(batch)
    static_capacity_tokens = static_steps * slots

    # Continuous batching: new items enter a free slot on the next step as soon as one finishes
    remaining = list(lengths)
    active: list[int] = []
    cont_steps = 0
    while remaining or active:
        while len(active) < slots and remaining:
            active.append(remaining.pop(0))
        if not active:
            break
        cont_steps += 1
        active = [rem - 1 for rem in active if (rem - 1) > 0]
    cont_capacity_tokens = cont_steps * slots

    return {
        "static_steps": static_steps,
        "static_utilization": round(static_useful_tokens / static_capacity_tokens, 3),
        "continuous_steps": cont_steps,
        "continuous_utilization": round(static_useful_tokens / cont_capacity_tokens, 3),
    }

print(simulate_slot_utilization([10, 120, 15, 100], slots=2))
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Continuous batching means infinite concurrent requests with zero latency impact | GPU VRAM/KV cache and compute still limit safe concurrency—too many concurrent requests can still increase latency |
| Continuous batching only helps when every request has the exact same length | It is especially helpful when requests have **varied** prompt/output lengths so finished short requests free slots immediately |
| Continuous batching is a prompt engineering technique | It is an inference serving/scheduling technique used in serving engines (such as vLLM) |
| You don't need load testing if your serving engine uses continuous batching | Always benchmark under realistic concurrency and token lengths to verify `p95` latency and throughput |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is continuous batching, and how does it differ from static batching?** Continuous batching schedules requests at each generation iteration/step so completed requests leave immediately and queued requests join as capacity opens, rather than holding batch slots/queues until an entire static batch finishes.
* **Q2. Why is continuous batching particularly beneficial for LLM token generation?** Because autoregressive decoding generates tokens incrementally and output lengths vary widely across requests—continuous batching reduces wasted slot time when short generations finish early and lets new requests start sooner.
* **Q3. What constraints still limit how aggressively you batch requests in production?** GPU memory (especially KV cache memory per active sequence), compute bandwidth/per-step latency, and your `p95` TTFT and end-to-end latency SLOs.
* **Q4. How do continuous batching and PagedAttention complement each other?** Continuous batching dynamically adds and removes sequences across iterations, while PagedAttention manages KV cache memory in paged blocks to avoid fragmentation and waste as active sequences change dynamically.

## 9. Test your understanding
1. What happens in continuous batching when a short request finishes before a long request in the same batch? *(Its slot frees up right away so another waiting request can join on the next step instead of waiting for the long request to finish.)*
2. Does continuous batching eliminate GPU VRAM/KV cache limits? *(No—KV cache memory and latency targets still bound safe concurrency.)*
3. Why is continuous batching helpful for mixed request lengths? *(Short sequences don't waste slots waiting behind long sequences.)*
4. Should you still measure `p95` latency under load? *(Yes.)*

**Key mental model:** Continuous batching schedules token generation step by step so finished requests release capacity immediately—boosting utilization while still bounded by KV cache memory and latency SLOs.
Reply next for the next 5 guides (05-11 PagedAttention through 05-15 Async Job Pipelines), or tell me if you'd like a different concept or area next.
