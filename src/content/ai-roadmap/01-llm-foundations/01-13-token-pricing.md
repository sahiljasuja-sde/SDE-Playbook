---
title: "Token Pricing in LLMs — From Basics to Practical Usage"
order: 113
subsection: "Area 01: LLM Foundations"
tags: [ai-roadmap, llm, area-01, concept-13]
---

# Token Pricing in LLMs — From Basics to Practical Usage

**Token pricing** is how most LLM APIs bill usage: you pay based on the number of **input tokens**, **output tokens**, and (where applicable) **cached input tokens** or reasoning tokens—rather than a flat per-request fee.

Understanding token pricing is essential for estimating unit economics, setting budgets, and preventing runaway bills before traffic scales.

## 1. Real-world example: Estimating daily cost for a support bot
Suppose an e-commerce assistant handles `40,000` conversations/day, averaging `3` LLM turns per conversation (`120,000` calls/day). Suppose each call uses:
* `1,200` input tokens
* `250` output tokens

Assume illustrative rates of `$1.50 / 1M` input tokens and `$6.00 / 1M` output tokens:
* Input cost per call: $\frac{1,200 \times 1.50}{1,000,000} = \$0.0018$
* Output cost per call: $\frac{250 \times 6.00}{1,000,000} = \$0.0015$
* Cost per call: $\$0.0018 + \$0.0015 = \$0.0033$
* Daily cost (`120,000` calls): $120,000 \times \$0.0033 = \$396.00/\text{day}$ (`~$11,880/month` before caching or routing optimizations).

## 2. Why output tokens often cost more than input tokens
* **Sequential generation vs. parallel prefill:** Input tokens can be processed in parallel during prefill, whereas output tokens are generated sequentially step-by-step during autoregressive decoding.
* **Practical implication:** A bloated `2,000`-word answer costs far more than a crisp `120`-word answer—and on reasoning models, hidden/internal thinking tokens also contribute to token usage and cost.

## 3. Key levers that drive your LLM bill
1. **Call volume (`requests/day`):** Triggered by user traffic, retries, loops, or background jobs.
2. **Prompt size (`input tokens`):** System prompts, chat history, retrieved RAG chunks, and tool schemas.
3. **Response & reasoning length (`output/thinking tokens`):** Verbosity, long explanations, or high reasoning effort.
4. **Model tier & caching:** Routing easy tasks to smaller/cheaper models and leveraging prompt/semantic caching.

## 4. Practical example: Catching an infinite retry or agent loop early
Suppose an agent runs up to `15` tool steps per user task instead of `4` steps, and each step re-sends `6,000` tokens of context:
* `15` steps $\times 6,000 = 90,000$ input tokens for a *single* user request instead of `24,000` tokens (`3.75x` the input tokens).
* Setting **step limits**, **max output tokens**, and **per-user/per-feature token budgets** stops a single bug or abusive user from burning your monthly budget in hours.

## 5. Token pricing in RAG, agents & system design
* **RAG cost control:** Retrieving `4` focused chunks (`1,600` tokens) instead of `15` noisy chunks (`6,000` tokens) cuts input tokens by over `70%` on the retrieval portion.
* **Per-feature & per-user tracking:** Track cost per feature and per user (`total spend / requests`) so you know which feature actually drives spend.

## 6. Practical: Calculate request and daily token cost in Python
```python
def estimate_llm_cost(
    input_tokens: int,
    output_tokens: int,
    input_price_per_1m: float,
    output_price_per_1m: float,
    cached_input_tokens: int = 0,
    cached_input_price_per_1m: float | None = None,
) -> float:
    uncached_input = max(0, input_tokens - cached_input_tokens)
    cached_rate = input_price_per_1m if cached_input_price_per_1m is None else cached_input_price_per_1m

    input_cost = (uncached_input / 1_000_000) * input_price_per_1m
    cached_cost = (cached_input_tokens / 1_000_000) * cached_rate
    output_cost = (output_tokens / 1_000_000) * output_price_per_1m
    return round(input_cost + cached_cost + output_cost, 6)

per_call = estimate_llm_cost(
    input_tokens=2000,
    output_tokens=300,
    input_price_per_1m=2.0,
    output_price_per_1m=8.0,
    cached_input_tokens=1200,
    cached_input_price_per_1m=0.5,
)
print("Cost per call ($):", per_call)
print("Cost for 50,000 calls ($):", round(per_call * 50_000, 2))
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Input and output tokens always cost the same per token | Output tokens commonly cost more per token than input tokens |
| API cost is charged per message or per character | Most LLM APIs meter usage in tokens (input, output, cached, reasoning) |
| A cheaper model per 1M tokens always costs less per task | If a cheaper model needs 4x retries or 5x verbose tokens to succeed, net cost can be higher |
| You only need to watch token cost after launching to everyone | Estimate unit economics and set token budgets/caps before scaling traffic |

## 8. SDE2 / AI engineering interview questions
* **Q1. How do input tokens, output tokens, and cached tokens differ in billing?** Input tokens bill prompt tokens sent to the model, output tokens bill generated tokens (often at a higher rate), and cached tokens apply discounted/cached pricing when a prefix hits cache.
* **Q2. Why can an unguarded agent loop cause a sudden spike in LLM spend?** Each step can append tool outputs/history and invoke the model again, multiplying input and output tokens across many iterations.
* **Q3. How do you reduce token cost without hurting product quality?** Trim unnecessary prompt/history bloat, retrieve fewer/better RAG chunks, use prompt/semantic caching, route easy requests to smaller models, cap max output tokens, and measure quality on evals.
* **Q4. What metric helps evaluate unit economics of a feature?** Cost per request (and cost per successful task), tracked alongside quality and p95 latency.

## 9. Test your understanding
1. Do output tokens generally cost the same as or more than input tokens? *(Often more per token than input tokens.)*
2. If you double the number of agent steps on a task, what happens to token usage? *(It generally increases substantially as steps and accumulated context grow.)*
3. Why track cost per feature rather than only total monthly spend? *(To spot which feature or workflow drives spend and where optimizations pay off.)*
4. Can routing simple queries to a smaller model lower cost? *(Yes, when evaluated to maintain quality on those queries.)*

**Key mental model:** Token pricing multiplies volume by input, output, and reasoning/cached token counts—control prompt size, output length, loops, and model routing deliberately.
