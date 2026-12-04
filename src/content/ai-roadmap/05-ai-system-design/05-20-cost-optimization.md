---
title: "Cost Optimization in AI System Design — From Basics to Practical Usage"
order: 520
subsection: "Area 05: AI System Design"
tags: [ai-roadmap, system-design, area-05, concept-20]
---

# Cost Optimization in AI System Design — From Basics to Practical Usage

**Cost optimization** in AI system design is the disciplined practice of **lowering total cost per completed request, task, or user**—across LLMs, embeddings, rerankers, vector/database infrastructure, compute, and retries—by combining **model routing, caching, token/context budgets, batching/async execution, right-sized architecture/infrastructure, and loop/retry discipline** while **measuring quality, latency, and reliability** so you never "save money" by breaking accuracy or safety.

In AI products, cost is rarely just one single lever—small improvements across prompt tokens, model routing, caching, and wasted retries compound into major savings at scale.

## 1. Real-world example: Cutting cost per task without hurting quality
Suppose an AI support/engineering product has a baseline cost of `$0.018` per request across `100,000` monthly requests (`$1,800/month` in model/API spend):
* **Step 1 — Context & prompt trimming:** Deduplicate chunks, cap context to top-`4` relevant passages, and summarize verbose tool outputs $\rightarrow$ cuts average input tokens by `35%`.
* **Step 2 — Model routing:** Route routine lookups/formatting to a fast, lower-cost model and reserve the stronger model for complex multi-step reasoning (`05-01`).
* **Step 3 — Prefix/response caching & bounded loops:** Reuse shared prompt prefixes (`05-04`), cache deterministic lookups/embeddings with proper keys/TTLs (`04-07`), and cap agent steps/retries (`03-19`, `04-08`) so loops don't burn extra calls.
* **Step 4 — Verify on evals:** Run the golden dataset after each change to confirm accuracy, faithfulness, tool-call accuracy, and `p95` latency stay within target bounds.

## 2. Why cost optimization must be measured *per task* alongside quality
* **Cost per single LLM call vs. cost per completed task:** An agent that makes `6` sloppy calls or retries blindly `4` times costs more per completed task than a well-scoped flow that finishes in `2` clean calls—even if the per-token rate is identical.
* **Never optimize cost in a vacuum:** Cutting context or using a cheaper model blindly can lower billable tokens while hurting accuracy, faithfulness, or user trust—always check quality and `p95` latency on your golden dataset.

## 3. High-leverage cost-optimization levers in AI system design
1. **Prompt & Context Efficiency:** Shorter, clearer system prompts; deduplicated/reranked retrieval chunks; compact tool outputs; token budgets (`05-05`, `05-19`).
2. **Model Selection & Routing:** Match model tier to task complexity (`05-01`), use RAG for fresh/private facts instead of unnecessary retraining (`05-18`), and evaluate GPU vs. API cost against real utilization (`05-13`).
3. **Caching & Batching:** Prompt prefix caching (`05-04`), scoped exact/embedding/tool caching (`04-07`), and async batch inference for non-real-time workloads (`05-14`, `05-15`).
4. **Loop, Retry & Quota Discipline:** Step caps, per-run/per-tenant token budgets, bounded jittered retries, and monitoring cost per feature/tenant (`04-05`, `05-16`, `05-17`).

## 4. Practical example: Hidden cost of ungrounded retries & bloated context
Suppose a RAG pipeline sends `10,000` input tokens per request because chunking/top-`k` is untuned, and hits `30%` retry/fallback overhead due to unpaced bursts:
* Fixing both context bloat and burst pacing reduces input tokens *and* avoids wasted retry calls—delivering a double win on cost and latency.

## 5. Cost Optimization Across the Entire AI Engineering Stack
* **Synthesizes Area 05:** Brings together `Model Routing` (`05-01`), `Prefix Caching` (`05-04`), `Token Budgets` (`05-05`), `GPU vs. API Cost` (`05-13`), `Batch Inference` (`05-14`), `Provider Rate Limits` (`05-16`), `Multi-Tenant Design` (`05-17`), and `Context Window Management` (`05-19`).

## 6. Practical: Cost-per-task & savings simulator across optimizations in Python
```python
from dataclasses import dataclass

@dataclass
class WorkloadCostModel:
    requests_per_month: int
    avg_input_tokens: int
    avg_output_tokens: int
    input_cost_per_1m: float
    output_cost_per_1m: float
    avg_calls_per_request: float = 1.0

    def monthly_cost_usd(self) -> float:
        total_in = self.requests_per_month * self.avg_input_tokens * self.avg_calls_per_request
        total_out = self.requests_per_month * self.avg_output_tokens * self.avg_calls_per_request
        return (total_in / 1_000_000.0) * self.input_cost_per_1m + (total_out / 1_000_000.0) * self.output_cost_per_1m

baseline = WorkloadCostModel(
    requests_per_month=100_000,
    avg_input_tokens=6000,
    avg_output_tokens=500,
    input_cost_per_1m=2.00,
    output_cost_per_1m=6.00,
    avg_calls_per_request=1.4,
)

optimized = WorkloadCostModel(
    requests_per_month=100_000,
    avg_input_tokens=3600,
    avg_output_tokens=420,
    input_cost_per_1m=0.80,
    output_cost_per_1m=2.40,
    avg_calls_per_request=1.1,
)

base_m = baseline.monthly_cost_usd()
opt_m = optimized.monthly_cost_usd()
print(f"Baseline monthly cost:  ${base_m:.2f}")
print(f"Optimized monthly cost: ${opt_m:.2f}")
print(f"Estimated monthly savings: ${base_m - opt_m:.2f} ({((base_m - opt_m) / base_m) * 100:.1f}%)")
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Cost optimization means using the cheapest model on every single request regardless of quality | Route appropriately, trim waste, cache cleanly, and validate that accuracy, faithfulness, and tool behavior stay strong on evals |
| Only output tokens cost money | Input tokens often dominate total spend—especially with long contexts, RAG chunks, system prompts, and multi-step loops |
| Wasted retries and loops don't affect monthly spend | Retries, redundant tool calls, and runaway loops multiply token/API calls—bound steps and retries and track cost per task |
| Cost optimization is a one-time task before launch | Monitor cost per request/task/feature/tenant continuously as traffic, prompts, and models evolve |

## 8. SDE2 / AI engineering interview questions
* **Q1. How do you approach cost optimization in a production AI system without sacrificing quality?** Combine multiple levers—curating/budgeting input context and compacting tool outputs, routing simpler tasks to lighter/cheaper models, leveraging prefix/scoped caching and async batching where appropriate, capping agent steps and bounded retries, and evaluating every change on a golden dataset to verify quality and `p95` latency hold.
* **Q2. Why should you measure cost per completed task/workflow rather than only cost per API call?** Because multi-step agents, retries, fallbacks, or extra retrieval/rerank calls can trigger multiple calls per user task—so cost per completed task (and per feature/tenant) reflects true operational cost.
* **Q3. How do context size and agent loop length affect token cost?** Input tokens are processed on every LLM call, and in multi-step agents or chat histories, accumulating context across steps multiplies token cost—making context budgeting, compaction, and step caps high-impact levers.
* **Q4. What metrics and alerts should you put in place around AI cost?** Track total cost, cost per request/task, input/output/cached token volume, cache hit rate, retry/fallback rate, and cost broken down by model, feature, and tenant, with alerts on anomalous spend spikes.

## 9. Test your understanding
1. Why should cost optimization always be paired with evaluation on a golden dataset? *(To make sure lower cost doesn't silently degrade accuracy, faithfulness, tool accuracy, or latency.)*
2. Name three levers that can reduce AI token/infrastructure cost. *(Examples: context trimming/budgets, model routing, prefix/scoped caching, async batching, or step/retry limits.)*
3. Why measure cost per task in agentic systems rather than only per model call? *(Because a single task may involve multiple LLM calls, tool calls, or retries.)*
4. Can input tokens make up a large share of total LLM cost? *(Yes—especially with large prompts, retrieved chunks, histories, or multi-step loops.)*

**Key mental model:** Cost optimization compounds across context efficiency, routing, caching, batching, and loop/retry discipline—always measured per task alongside quality and latency.
You have now completed all 20 extra-detailed guides for Area 05 (AI System Design — 05-01 through 05-20)!
