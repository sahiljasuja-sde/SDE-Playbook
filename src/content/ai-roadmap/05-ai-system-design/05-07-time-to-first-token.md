---
title: "Time to First Token (TTFT) in AI System Design — From Basics to Practical Usage"
order: 507
subsection: "Area 05: AI System Design"
tags: [ai-roadmap, system-design, area-05, concept-07]
---

# Time to First Token (TTFT) in AI System Design — From Basics to Practical Usage

**Time to First Token (TTFT)** is the elapsed time from when a client sends a request (or reaches the model/orchestrator) until the **first output token** arrives—measuring how long the user waits before seeing any initial response or progress.

In interactive chat, RAG, and agent UIs, **TTFT** is what users primarily feel as "snappiness" or lag—even before the rest of a long answer finishes streaming.

## 1. Real-world example: A `1.8s` TTFT vs. a `280ms` TTFT
Suppose a user asks a question on a documentation assistant:
* **Pipeline A (No prefix cache, slow pre-steps):** Runs a `700ms` query rewrite + `450ms` uncached reranker + `650ms` full prefill over `9,000` prompt tokens $\rightarrow$ **TTFT = `1,800ms`**. Users feel a noticeable pause before anything appears.
* **Pipeline B (Lean context, prefix cache hit, fast model):** Sends `2,200` tokens with a cached system/doc prefix and skips unnecessary pre-steps on simple queries $\rightarrow$ **TTFT = `280ms`**. The first words appear almost immediately.

## 2. What drives TTFT in real AI systems?
TTFT includes **everything before the first generated token**, not just raw model math:
* **Pre-model pipeline steps:** Auth, rate-limit checks, query rewriting, embedding/vector/BM25 retrieval, reranking, guardrails, and context assembly.
* **Prompt / prefill size:** Processing longer input prompts (prefill) takes more compute before the first output token is emitted—unless offset by **prefix caching** on shared leading tokens.
* **Model routing, queue wait & serving load:** Queuing delays under high concurrency, heavier model tiers/reasoning overhead, or cold/autoscaling instances increase TTFT.

## 3. How to reduce TTFT in production
1. **Trim & budget input context:** Send only deduplicated, relevant chunks and concise history—fewer uncached input tokens means faster prefill.
2. **Use prefix caching & model routing:** Keep static prefixes first for prefix cache reuse, and route simple queries to fast low-latency models when appropriate.
3. **Avoid slow sequential pre-steps when not needed:** Run independent lookups concurrently where safe, skip unnecessary rewriters/rerankers on clear queries, and monitor `p50` and `p95` TTFT per stage.

## 4. Practical example: Breaking down TTFT across stages
Suppose end-to-end TTFT is `1,200ms`:
* `retrieval + rerank`: `380ms`
* `context build + network/queue`: `140ms`
* `model prefill to first token`: `680ms`

Measuring **stage-level TTFT/latency** shows where time actually goes—preventing you from optimizing model prefill when retrieval/reranking was taking half the wait time.

## 5. Time to First Token in Streaming Responses, Prefix Caching & Throughput vs. Latency
* **Pairs with `Streaming Responses` (`05-06`), `Prefix Caching` (`05-04`), and `Throughput vs. Latency` (`05-08`):** Track `p50` and `p95` TTFT alongside total generation time and token cost.

## 6. Practical: Measure TTFT and total generation time in Python
```python
import time
from typing import Iterator

def measure_stream_timings(token_stream: Iterator[str]) -> dict:
    start = time.perf_counter()
    first_token_time: float | None = None
    tokens: list[str] = []

    for tok in token_stream:
        now = time.perf_counter()
        if first_token_time is None:
            first_token_time = now
        tokens.append(tok)

    end = time.perf_counter()
    ttft_ms = ((first_token_time - start) * 1000.0) if first_token_time is not None else 0.0
    total_ms = (end - start) * 1000.0

    return {
        "ttft_ms": round(ttft_ms, 2),
        "total_time_ms": round(total_ms, 2),
        "tokens_emitted": len(tokens),
        "text": "".join(tokens),
    }

def simulated_model_stream() -> Iterator[str]:
    time.sleep(0.04)  # simulated prefill / first-token wait
    for w in ["TTFT ", "measures ", "wait ", "until ", "first ", "token."]:
        time.sleep(0.01)
        yield w

print(measure_stream_timings(simulated_model_stream()))
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| TTFT is the same as total request completion time | TTFT is only the time until the **first** token arrives; total completion time includes generating all remaining tokens |
| TTFT only depends on the LLM weights | Pre-model steps (retrieval, reranking, guardrails), queue wait, prompt length, and prefix caching all affect TTFT |
| Average (`p50`) TTFT is enough to monitor | Also track `p95` and `p99` TTFT so you catch tail spikes under load or large contexts |
| Bigger prompts always have the same TTFT as short prompts | Larger uncached input prompts increase prefill work and can raise TTFT |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is Time to First Token (TTFT) and why does it matter in interactive AI apps?** TTFT is the latency from request start until the first output token is emitted; it matters because users perceive initial responsiveness based on how fast the response begins appearing, especially on longer answers.
* **Q2. What factors contribute to high TTFT in a RAG or agent system?** Long uncached input prompts (prefill overhead), slow or sequential pre-generation steps (retrieval, reranking, query rewriting, guardrails), model queuing/load, and heavier model tiers or cold starts.
* **Q3. How can you lower TTFT in production?** Reduce uncached input tokens via leaner context/deduplication, leverage prefix caching with stable leading prefixes, route simple queries to faster models, parallelize independent pre-steps where safe, and avoid unnecessary extra model calls.
* **Q4. Why measure TTFT separately from total response time?** A system might have a great `250ms` TTFT for immediate feedback yet take `8s` for a massive output, or have a slow `2.5s` TTFT due to heavy prefill/retrieval even on a short answer—separating them pinpoints where latency lives.

## 9. Test your understanding
1. What does Time to First Token (TTFT) measure? *(How long it takes from request start until the first output token arrives.)*
2. Name two things that can increase TTFT in a RAG pipeline. *(Long uncached prompt context / prefill work, or slow retrieval/reranking/queueing before generation starts.)*
3. How can prefix caching help TTFT? *(By reusing cached KV state for shared leading prompt tokens instead of recomputing prefill from scratch.)*
4. Why track `p95` TTFT rather than only mean TTFT? *(To catch slow tail waits experienced by users during spikes or heavy requests.)*

**Key mental model:** TTFT is what users feel as initial speed—trim uncached prompt bloat, keep pre-steps lean, reuse prefixes, and track `p50`/`p95` TTFT across stages.
