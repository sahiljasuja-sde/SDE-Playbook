---
title: "Model Routing in AI System Design — From Basics to Practical Usage"
order: 501
subsection: "Area 05: AI System Design"
tags: [ai-roadmap, system-design, area-05, concept-01]
---

# Model Routing in AI System Design — From Basics to Practical Usage

**Model routing** directs incoming requests (or sub-tasks inside a workflow) to **different models** based on task complexity, latency budget, cost target, or capability requirements—for example, sending simple classification, extraction, or straightforward lookups to a fast, low-cost model while routing complex multi-step reasoning, nuanced synthesis, or high-stakes tasks to a stronger model.

Instead of paying top-tier latency and token cost on every trivial request—or relying on a weak model for hard problems—model routing matches model capability and cost to the actual demand of each request.

## 1. Real-world example: Routing simple lookups vs. complex synthesis
Suppose an engineering & product assistant handles `20,000` queries/day:
* **Simple / routine queries (~65% of traffic):** *"What does HTTP 409 mean on `/v1/payments`?"* or *"Format these 5 bullet points as JSON."* $\rightarrow$ Routed to a **fast, cost-effective model** with low latency and low token cost.
* **Complex / multi-step queries (~35% of traffic):** *"Compare our retry/idempotency behavior across checkout, webhooks, and refunds, highlight race conditions, and propose a rollout plan."* $\rightarrow$ Routed to a **stronger reasoning/synthesis model**.

This keeps responses snappy and economical on routine traffic while preserving high quality where deeper reasoning is needed.

## 2. Why model routing matters in AI system design
* **Cost-quality optimization:** Unit economics improve when easy/high-volume requests don't consume expensive frontier tokens.
* **Tail-latency control:** Faster models on simple paths lower overall `p50`/`p95` latency and free up capacity on heavier models.
* **Task-level specialization:** Different models can also excel at specific sub-tasks (e.g., fast routing/classification, structured extraction, or long-context synthesis).

## 3. How to design a reliable model router
1. **Start with clear, deterministic or lightweight signals:** Use rule-based/feature signals first (task type, prompt/context length, structured-output vs. open reasoning, latency SLA, or a fast classifier/heuristic) before adding extra LLM routing overhead.
2. **Include a safe fallback & confidence/escalation path:** If a lightweight model's output fails schema validation or signals low confidence/uncertainty on a hard case, allow escalation or fallback—bounded by budgets and step limits.
3. **Evaluate routing decisions on your golden dataset:** Compare `always-strong`, `always-fast`, and `routed` across accuracy/faithfulness, `p95` latency, and cost per request.

## 4. Practical example: Routing overhead vs. savings
Suppose a router itself makes a `400ms` extra LLM call just to decide which model should answer a `300ms` simple question:
* Adding a slow model call just to route simple queries can *increase* latency on easy requests!
* Using fast deterministic rules, feature checks, or a very low-latency lightweight classifier keeps routing overhead tiny.

## 5. Model Routing in AI System Design, Fallbacks & Cost Optimization
* **Pairs with `Model Fallbacks` (`05-02`), `Token Budgets` (`05-05`), and `Cost Optimization` (`05-20`):** Routing chooses the initial model tier; fallbacks handle provider outages/timeouts; budgets cap spend per user/request.
* **Observability:** Log `routed_model`, `route_reason`, `input_tokens`, `output_tokens`, `latency_ms`, and estimated cost on every trace.

## 6. Practical: Rule-and-feature model router in Python
```python
from dataclasses import dataclass

@dataclass
class RouteDecision:
    selected_model: str
    tier: str
    reason: str

def route_request(
    prompt: str,
    estimated_context_tokens: int,
    requires_deep_reasoning: bool = False,
    max_latency_ms: int = 2000,
) -> RouteDecision:
    heavy_keywords = ("architect", "trade-off", "tradeoff", "root cause", "compare", "multi-step", "migration")
    lower_q = prompt.lower()
    has_complex_cue = requires_deep_reasoning or any(k in lower_q for k in heavy_keywords)

    if max_latency_ms <= 900 and not requires_deep_reasoning:
        return RouteDecision(
            selected_model="fast-model-v1",
            tier="fast",
            reason="Strict low-latency budget without deep-reasoning requirement.",
        )

    if has_complex_cue or estimated_context_tokens > 8000:
        return RouteDecision(
            selected_model="strong-model-v1",
            tier="strong",
            reason="Complex reasoning cue or large context window.",
        )

    return RouteDecision(
        selected_model="fast-model-v1",
        tier="fast",
        reason="Standard/routine request suitable for fast tier.",
    )

print(route_request("What is HTTP 429?", estimated_context_tokens=400))
print(route_request("Compare trade-offs and root cause for webhook retries across 3 services.", estimated_context_tokens=3200))
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Model routing always requires an expensive LLM call just to pick the model | Fast deterministic rules, metadata/length checks, or lightweight classifiers often route cleanly with minimal overhead |
| A fast/cheap model can never handle any production task | Fast models perform very well on clear lookups, extraction, formatting, and scoped tasks when validated on evals |
| Routing never needs evaluation | Always benchmark routing against single-model baselines on quality, `p95` latency, and cost |
| Model routing replaces fallback handling on provider errors | A routed model can still hit `429` or `5xx`—pair routing with retries and model fallbacks |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is model routing in AI system design, and what problem does it solve?** Model routing dynamically selects which model serves a request or sub-task based on complexity, context size, latency SLA, or cost targets—reducing cost and latency on routine requests while preserving stronger model capability for harder tasks.
* **Q2. What signals can a model router use, and how do you avoid routing overhead hurting latency?** Signals include task type/intent, prompt/context length, latency budget, or lightweight classifiers/rules; to keep overhead low, prefer fast rules/heuristics or low-latency classifiers over heavy extra model calls on simple paths.
* **Q3. How do you verify that model routing doesn't silently hurt answer quality?** Run golden-dataset evaluations comparing the routed policy against strong-model and fast-model baselines across accuracy, faithfulness, tool/schema compliance, `p95` latency, and cost per request.
* **Q4. How do model routing and model fallbacks differ?** Model routing selects the *initial* target model based on request characteristics/budgets before execution, whereas model fallback switches to an *alternative* model/provider when the primary choice fails, times out, or hits rate limits.

## 9. Test your understanding
1. Why send simple lookups or formatting tasks to a fast/lower-cost model while reserving a stronger model for harder tasks? *(To lower cost and latency on routine traffic while keeping higher reasoning/synthesis quality where needed.)*
2. What happens if your router itself adds a slow model call on every trivial query? *(It can add latency overhead on fast requests.)*
3. Should you test a routed setup against single-model baselines on your eval set? *(Yes.)*
4. Does model routing replace handling upstream `429`/`5xx` errors? *(No—still pair with bounded retries and model fallbacks.)*

**Key mental model:** Model routing matches model strength and cost to request complexity and latency budgets—keep routing lightweight and verify quality, latency, and cost on evals.
