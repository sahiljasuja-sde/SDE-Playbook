---
title: "Reasoning Models in LLMs — From Basics to Practical Usage"
order: 110
subsection: "Area 01: LLM Foundations"
tags: [ai-roadmap, llm, area-01, concept-10]
---

# Reasoning Models in LLMs — From Basics to Practical Usage

**Reasoning models** are LLMs specifically trained (often using reinforcement learning on verifiable/multi-step reasoning tasks) to "think" through problems at length—generating internal reasoning/thinking tokens before producing a final response.

Compared to standard fast chat models, reasoning models often perform stronger on complex math, coding, multi-step planning, and hard debugging, at the cost of higher latency and token spend.

## 1. Real-world example: Diagnosing a subtle race condition
Suppose a distributed worker occasionally processes the same job twice after a lease timeout:
* **Standard fast model:** Might give a quick, high-level checklist (`check retries, use locks, inspect logs`).
* **Reasoning model:** Spends extra thinking tokens tracing interleavings across worker heartbeats, lease renewal timing, network delays, and idempotency keys before recommending concrete fixes and edge cases.

## 2. Why reasoning models differ from standard prompting
* **Trained for deliberate multi-step search/verification:** Instead of relying solely on a prompt phrase like *"think step by step"*, reasoning models are trained to explore hypotheses, check intermediate steps, and backtrack or refine during generation.
* **Thinking tokens consume budget and time:** The model generates reasoning/thinking tokens before emitting its visible answer, which directly affects **Time to First Token (TTFT)**, total latency, and cost.

## 3. Trade-offs: Reasoning models vs. non-reasoning models
* **Strengths:** Complex algorithms, tricky debugging, formal/multi-constraint planning, hard analytical tasks.
* **Trade-offs:**
  * **Slower:** More tokens generated before the final answer finishes (and often higher TTFT).
  * **Pricier:** More output/reasoning tokens per request, and sometimes higher per-token pricing.
  * **Overkill for simple tasks:** Greeting users, summarizing short text, basic extraction, or simple routing rarely need heavy reasoning.

## 4. Practical example: Routing hard vs. easy requests
Suppose you build a coding & support assistant handling `30,000` requests/day:
* `85%` of requests are straightforward questions, doc lookups, or small edits $\rightarrow$ route to a fast, lower-cost standard model.
* `15%` of requests involve gnarly bug root-cause analysis or architecture trade-offs $\rightarrow$ route to a reasoning model (or escalate when confidence/complexity warrants it).

This pairs well with **model routing** and **token budgets** so you don't pay reasoning-model latency and cost on every trivial query.

## 5. Reasoning models in RAG & agent applications
* **Complex multi-document synthesis:** Useful when combining multiple constraints, exceptions, and edge cases from retrieved docs.
* **Agent planning & verification:** Helpful for breaking ambiguous goals into sub-tasks and checking edge cases, while keeping tool permissions and step limits strictly enforced in code.

## 6. Practical: Configure reasoning effort & token budget cleanly in Python
```python
def build_request_config(task_complexity: str) -> dict:
    if task_complexity == "hard":
        return {
            "mode": "reasoning",
            "reasoning_effort": "medium",  # e.g. low / medium / high depending on provider
            "max_completion_tokens": 4096,
        }
    return {
        "mode": "standard",
        "temperature": 0.2,
        "max_output_tokens": 800,
    }

print("Simple task config:", build_request_config("simple"))
print("Hard task config:", build_request_config("hard"))
```
*(Exact parameter names and supported effort levels vary by model provider and SDK.)*

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Reasoning models are always better for every task | They are slower and costlier; standard models are often faster and sufficient for routine tasks |
| Reasoning tokens don't affect latency or cost | Generating thinking tokens takes time and incurs token charges |
| You never need good prompts or context with a reasoning model | Clear requirements, constraints, and relevant context still strongly affect results |
| Reasoning models replace retrieval or tool execution | They still need accurate external facts/tools rather than guessing private or live data |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is a reasoning model and how does it differ from a standard chat model?** It is trained to work through multi-step reasoning before answering, typically taking more time and generating more tokens to solve harder logic, math, coding, or planning problems.
* **Q2. Why shouldn't you send every production request to a reasoning model?** Higher latency and higher token cost hurt user experience and unit economics on simple tasks that a fast standard model handles well.
* **Q3. How do reasoning models fit into AI System Design?** Pair them with model routing (sending easy requests to fast/cheap models and hard ones to reasoning models) and explicit token/latency budgets.
* **Q4. What can affect latency on a reasoning model?** Prompt length, reasoning effort/verbosity, problem complexity, and serving load/batching.

## 9. Test your understanding
1. Are reasoning models generally faster or slower than standard fast models for simple tasks? *(Slower, due to multi-step reasoning token generation.)*
2. Why is routing only complex tasks to a reasoning model a smart production pattern? *(It balances accuracy on hard problems against cost and latency on routine queries.)*
3. Do reasoning tokens take time and cost money? *(Yes.)*
4. Should you still ground reasoning models with accurate context and tools for external facts? *(Yes.)*

**Key mental model:** Reasoning models invest extra thinking tokens and time for harder multi-step problems—reserve them for tasks that need deep reasoning and measure cost/latency trade-offs.
Reply next to get the next 5 detailed Markdown guides (01-11 Structured Outputs through 01-15 Multimodal Inputs), or tell me which concept or area you want next.
