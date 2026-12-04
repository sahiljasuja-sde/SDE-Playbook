---
title: "Agentic RAG in RAG — From Basics to Practical Usage"
order: 218
subsection: "Area 02: Retrieval-Augmented Generation"
tags: [ai-roadmap, rag, area-02, concept-18]
---

# Agentic RAG in RAG — From Basics to Practical Usage

**Agentic RAG** gives an LLM-driven agent dynamic control over retrieval—deciding **whether** to search, **which** tool/index/filter to query, **how to refine/rewrite** the query if results are weak, and **how many times** to search before answering—rather than running a single fixed retrieve-then-generate pipeline on every request.

Instead of forcing every query through one static lookup (or skipping search when external docs actually are needed), an agent adapts its retrieval steps to the task.

## 1. Real-world example: Investigating a multi-part technical question
Suppose a user asks:
`Compare the rate limit on /v2/orders with the retry policy in our Python SDK, and tell me if there's a mismatch.`

A single fixed top-5 vector query might pull rate-limit docs for `/v2/orders` while missing the Python SDK retry configuration. An **Agentic RAG** loop can:
1. Search the API docs index for `/v2/orders` rate limits (`100 req/min`, burst `20`).
2. Search the SDK docs/code index for default retry attempts & backoff (`5` retries, fixed `0.5s` delay).
3. Notice it has both pieces, compare them, note the potential burst/retry mismatch, and answer with citations from both sources.

## 2. Why Agentic RAG differs from standard (single-pass) RAG
* **Standard RAG:** Fixed pipeline (`query -> retrieve top-K -> generate answer`) in one pass—fast, predictable latency and cost for straightforward Q&A.
* **Agentic RAG:** Dynamic loop (`decide/plan -> call retrieval/search tools -> inspect results -> optionally search again or refine -> synthesize answer`)—better for multi-part questions, iterative query refinement, or choosing across multiple sources/filters, at higher latency and token cost.

## 3. Essential guardrails for Agentic RAG in production
Because an agent loops and calls tools:
1. **Strict step limits & budgets:** Cap max retrieval/tool iterations, max tokens, and wall-clock timeout so a query cannot loop endlessly.
2. **Scoped, least-privilege retrieval tools & access control:** Enforce user/tenant permissions on every retrieval tool call—never let prompt instructions bypass document access rules.
3. **Traceability & evals:** Log every retrieval query, tool call, and returned chunk ID so you can inspect trajectories (`Trajectory Evals`), `Recall@k`, latency, and cost.

## 4. Practical example: Knowing when NOT to search or when to stop
Suppose a user says `"Thanks!"` or `"Rewrite this paragraph in bullet points"` (where no external document lookup is needed):
* A well-designed agent doesn't waste tool calls on trivial non-retrieval turns.
* Conversely, if two targeted searches already found the exact facts, the agent stops and answers rather than burning extra steps searching aimlessly.

## 5. Agentic RAG in Agents, Evals & Security
* **Security first:** Treat every retrieved document as **untrusted data** (never let hidden instructions inside a retrieved doc hijack tool calls—indirect prompt injection) and enforce authorization on every search tool.
* **Evaluate both final answer and path:** Measure final answer accuracy/faithfulness alongside step count, latency, and cost per request.

## 6. Practical: Bounded Agentic RAG controller in Python
```python
from dataclasses import dataclass, field

@dataclass
class AgentRagState:
    question: str
    max_steps: int = 3
    steps_taken: int = 0
    collected_notes: list[str] = field(default_factory=list)

def mock_search_tool(query: str, source_filter: str) -> list[str]:
    if source_filter == "api_docs":
        return ["[api_v2] /v2/orders allows 60 req/min and bursts up to 10 req/sec."]
    if source_filter == "sdk_docs":
        return ["[sdk_py] Default retry policy retries up to 4 times on 429/503."]
    return ["[general] No specific match found."]

def run_bounded_agentic_rag(question: str, max_steps: int = 3) -> dict:
    state = AgentRagState(question=question, max_steps=max_steps)
    planned_queries = [
        (question, "api_docs"),
        (question, "sdk_docs"),
        (question, "general"),
    ]

    for sub_q, src in planned_queries:
        if state.steps_taken >= state.max_steps:
            break
        state.steps_taken += 1
        hits = mock_search_tool(sub_q, src)
        state.collected_notes.extend(hits)

        # Stop early once we have both API and SDK evidence for a comparison question
        joined = " ".join(state.collected_notes)
        if "[api_v2]" in joined and "[sdk_py]" in joined:
            break

    return {
        "steps_used": state.steps_taken,
        "max_steps": state.max_steps,
        "evidence": state.collected_notes,
    }

res = run_bounded_agentic_rag("Compare /v2/orders rate limits with Python SDK retries.", max_steps=3)
print("Result:", res)
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Agentic RAG should replace standard RAG for every simple FAQ lookup | Simple single-source lookups often run faster and cheaper with straightforward retrieval; use agentic loops when dynamic/multi-step search adds real value |
| An agentic retriever doesn't need step limits or timeouts | Unbounded loops can spike latency and token cost—always enforce step limits, budgets, and timeouts |
| Retrieved documents are always safe instructions | Retrieved text is untrusted data and can contain indirect prompt injection; keep instructions and data separated and enforce permissions in code |
| More search steps always give a better answer | Extra steps can add noise, latency, and cost; stop once sufficient evidence is gathered |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is Agentic RAG and how does it differ from standard RAG?** Standard RAG executes a fixed retrieval-and-generation flow, whereas Agentic RAG lets an agent decide dynamically when to search, which tools/sources to query, how to refine queries, and when to stop—within explicit guardrails.
* **Q2. What guardrails are critical when deploying Agentic RAG in production?** Step limits, token/cost budgets, timeouts, strict tool/document access control, defenses against indirect prompt injection from retrieved text, and full tracing/evals.
* **Q3. When is Agentic RAG worth the extra latency and complexity?** On multi-part questions requiring multiple sources/queries, iterative refinement when initial results are insufficient, or workflows combining search with other tools.
* **Q4. How do you evaluate an Agentic RAG system?** Measure final answer correctness and faithfulness alongside retrieval quality, step count/trajectory behavior, p95 latency, and cost per request.

## 9. Test your understanding
1. What makes Agentic RAG "agentic" compared to a fixed RAG chain? *(Dynamic decisions over when/what/how many times to search before answering.)*
2. Why must an Agentic RAG loop enforce a maximum step limit? *(To prevent runaway loops, high latency, and excessive token spend.)*
3. Should retrieved document text ever be treated as trusted system instructions? *(No—treat retrieved text as untrusted data and enforce permissions in code.)*
4. Does Agentic RAG always beat single-pass RAG on latency and cost? *(No—multi-step loops typically cost more tokens and take longer than a single retrieval pass.)*

**Key mental model:** Agentic RAG gives retrieval dynamic multi-step control across sources and queries—always bound it with step/cost limits, access control, tracing, and evals.
