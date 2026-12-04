---
title: "Latency and Cost in AI Evals & Production — From Basics to Practical Usage"
order: 405
subsection: "Area 04: AI Evaluation and Production"
tags: [ai-roadmap, production, area-04, concept-05]
---

# Latency and Cost in AI Evals & Production — From Basics to Practical Usage

In production AI systems, **latency** (time to first token / end-to-end request or agent run duration, especially **p95** and **p99**) and **cost** (token usage, model pricing, embedding/reranker/vector/tool calls per request or task) are **first-class engineering metrics**—just as important as accuracy or faithfulness.

An AI feature that achieves high accuracy at `14 seconds` p95 latency or `$0.35` per simple query can fail user expectations or unit economics in production.

## 1. Real-world example: Cutting multi-step agent latency & token cost
Suppose a support/engineering assistant answers `10,000` queries/day, and an early prototype takes:
* `6.8s` average / `12.5s` p95 latency, and
* `~9,500` input tokens + `900` output tokens per request across redundant steps and oversized retrieved context.

By measuring **latency and cost** alongside accuracy on your eval set, you find two concrete wins:
1. Deduplicating chunks and capping retrieved context to top-`4` reranked passages cuts average input tokens by `~45%` (`~5,200` tokens instead of `9,500`).
2. Enforcing a clean `max_steps` cap and avoiding unnecessary extra LLM calls trims wasted round-trips—cutting latency and cost while keeping answer quality strong.

## 2. Why p95/p99 latency and per-task cost matter more than averages alone
* **Tail latency (`p95` / `p99`):** Average latency (`p50`) can look fine while `5%` of users hit slow multi-step loops, cold/heavy calls, or large contexts (`p95`/`p99`). Track **p95 and p99**, not just mean latency.
* **Cost per *completed task* (not just per call):** In agents with loops, retries, or sub-agents, one task might make `4–6` LLM calls plus tool/embedding/reranker calls—so measure total cost and tokens per **task/session**, and pair with accuracy so you don't cut cost by breaking quality.

## 3. Practical levers to optimize latency and cost
1. **Context & token budgeting:** Trim/compact verbose histories and tool outputs, deduplicate chunks, and send only needed context (`Context Engineering`).
2. **Right-sized models & routing:** Use smaller/faster models for routing, formatting, or lightweight steps where appropriate, and reserve heavier models for complex reasoning—always verifying on evals.
3. **Bounded loops, caching & early exits:** Enforce `max_steps`, token/cost budgets, and timeouts; avoid redundant calls; reuse cached results/prefixes where appropriate.

## 4. Practical example: Cost math for a daily workload
Suppose a workload runs `5,000` requests/day, each averaging `4,000` input tokens and `500` output tokens:

$$\text{Daily input tokens} = 5,000 \times 4,000 = 20,000,000\text{ tokens} \quad (20\text{M input tokens/day})$$

$$\text{Daily output tokens} = 5,000 \times 500 = 2,500,000\text{ tokens} \quad (2.5\text{M output tokens/day})$$

Even a `30%` reduction in average input tokens saves `6,000,000` input tokens every single day—showing why token efficiency and context budgeting compound directly into real operating cost.

## 5. Latency and Cost in Evals, Agents & Production Monitoring
* **Track as eval metrics, not afterthoughts:** Log `latency_ms`, `input_tokens`, `output_tokens`, and estimated `cost_usd` (or cost units) for every test case in your eval suite alongside quality metrics.
* **Watch quality-cost-latency trade-offs together:** Never optimize cost or latency blindly in isolation without checking whether accuracy, faithfulness, or tool-call accuracy dropped.

## 6. Practical: Track p95 latency, token totals & estimated cost in Python
```python
import math
from dataclasses import dataclass

@dataclass
class RunTelemetry:
    run_id: str
    latency_ms: float
    input_tokens: int
    output_tokens: int
    passed_quality: bool

def percentile(values: list[float], pct: float) -> float:
    if not values:
        return 0.0
    s = sorted(values)
    idx = max(0, min(len(s) - 1, math.ceil((pct / 100.0) * len(s)) - 1))
    return s[idx]

def summarize_runs(
    runs: list[RunTelemetry],
    input_cost_per_1m: float = 1.00,
    output_cost_per_1m: float = 3.00,
) -> dict:
    latencies = [r.latency_ms for r in runs]
    total_in = sum(r.input_tokens for r in runs)
    total_out = sum(r.output_tokens for r in runs)
    est_cost = (total_in / 1_000_000.0) * input_cost_per_1m + (total_out / 1_000_000.0) * output_cost_per_1m
    pass_rate = sum(1 for r in runs if r.passed_quality) / max(1, len(runs))

    return {
        "runs": len(runs),
        "pass_rate": round(pass_rate, 3),
        "p50_latency_ms": round(percentile(latencies, 50), 1),
        "p95_latency_ms": round(percentile(latencies, 95), 1),
        "total_input_tokens": total_in,
        "total_output_tokens": total_out,
        "estimated_cost_usd": round(est_cost, 6),
    }

sample_runs = [
    RunTelemetry("r1", 420, 1800, 220, True),
    RunTelemetry("r2", 510, 2100, 260, True),
    RunTelemetry("r3", 1950, 4800, 410, True),
    RunTelemetry("r4", 460, 1900, 200, False),
]
print("Summary:", summarize_runs(sample_runs))
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Average (`p50`) latency tells the full story of user experience | Tail latencies (`p95` and `p99`) reveal slow outliers, multi-step spikes, and heavy prompts that users actually feel |
| In agentic workflows, cost is just one LLM call's tokens | Multi-step loops, retries, sub-agents, embeddings, rerankers, and tool calls all add up across a task—measure cost per task/run |
| Cutting cost or latency by shrinking context never affects accuracy | Trimming too aggressively can drop needed facts—always measure quality alongside cost and latency on evals |
| Latency and cost only matter after launching to production | Measure latency, tokens, and cost during offline evals and experiments from day one |

## 8. SDE2 / AI engineering interview questions
* **Q1. Why should you track p95/p99 latency and per-task cost alongside quality metrics in AI systems?** Because real-world usability and unit economics depend on tail latency (slow outliers/loops) and total resource spend per completed request/task—a system can be accurate yet too slow or expensive to scale sustainably.
* **Q2. How do multi-step agent loops impact latency and cost compared to single-pass calls?** Each loop iteration can add another model call, tool call, and growing input token context (as history/observations accumulate), multiplying latency and token cost if steps and context aren't bounded and curated.
* **Q3. What engineering levers reduce latency and token cost without sacrificing reliability?** Curating/deduplicating and budgeting context tokens, compacting verbose tool outputs, enforcing step/timeout limits, routing simpler sub-tasks to lighter/faster models when validated, and using caching where appropriate—always verified on evals.
* **Q4. Why should cost/latency optimizations be evaluated against a golden dataset?** To ensure optimizations don't silently degrade answer accuracy, faithfulness, tool-call accuracy, or abstention behavior.

## 9. Test your understanding
1. Why check `p95` / `p99` latency in addition to average (`p50`) latency? *(Because tail latency captures slow outliers and multi-step spikes that hurt user experience.)*
2. In an agent loop, why can input token cost grow across steps? *(Because conversation history, tool calls, and observations accumulate across iterations.)*
3. Should you cut context size or model tier without checking quality on evals? *(No—always verify quality metrics alongside latency and cost.)*
4. Name two practical ways to keep token usage and latency in check. *(Budgeting/deduplicating context and enforcing step limits/compacting verbose outputs.)*

**Key mental model:** Treat latency (`p95`/`p99`) and per-task cost as core quality metrics alongside accuracy and faithfulness—optimize them deliberately and verify every trade-off on evals.
You now have the first 5 extra-detailed guides (04-01 through 04-05) for Area 04 (AI Evals & Production). Reply next to get the next 5 extra-detailed guides for Area 04 (04-06 Observability & Tracing through 04-10 CI/CD for AI), or tell me which concept or area you want next.
