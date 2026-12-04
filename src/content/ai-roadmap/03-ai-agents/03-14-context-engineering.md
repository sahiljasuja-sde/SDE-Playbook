---
title: "Context Engineering in AI Agents — From Basics to Practical Usage"
order: 314
subsection: "Area 03: AI Agents"
tags: [ai-roadmap, agents, area-03, concept-14]
---

# Context Engineering in AI Agents — From Basics to Practical Usage

**Context engineering** is the discipline of curating, structuring, prioritizing, and managing **everything placed into the model's context window** at each step—system/developer rules, tool schemas, retrieved chunks, short-term working state, and relevant long-term memory—so the model has the **right signal with minimal noise, bloat, or cost**.

Even a strong model can give wrong, slow, or expensive answers if fed a cluttered, contradictory, or oversized context window.

## 1. Real-world example: A cluttered prompt burying the relevant runbook rule
Suppose an incident-triage agent builds a `16,000`-token prompt containing:
* `6,000` tokens of verbose boilerplate and stale old chat turns,
* `8,000` tokens of 12 loosely related chunks (most about unrelated microservices), and
* Only `2,000` tokens for the actual current error log and the exact runbook rule on `503` retries.

**Context engineering** improves this by:
1. Keeping system instructions concise and structured with clear sections/boundaries.
2. Passing only the top relevant, deduplicated chunks and concise tool observations rather than huge raw dumps.
3. Summarizing/trimming old turns or keeping crisp working facts (`service`, `error_code`, `hypothesis`) so critical details stay prominent and token spend stays controlled.

## 2. Why context engineering goes beyond "just writing a prompt"
* **Attention & signal-to-noise ratio:** Packing unnecessary or conflicting text into context wastes tokens, increases latency, and can distract the model from the key facts/constraints it actually needs.
* **Cost & latency scale with input tokens:** Every extra input token is paid for and processed—especially repeatedly across every iteration of an agent loop.
* **Dynamic assembly per step:** In RAG and agents, context isn't static—it is assembled dynamically per request/step from instructions, tools, retrieved evidence, memory, and observations.

## 3. Core context-engineering techniques
1. **Clear sectioning & role separation:** Separate instructions, rules, retrieved reference data (treated as data), and recent observations clearly.
2. **Selective retrieval & deduplication:** Retrieve only what's relevant (`top-K` / reranked / filtered), deduplicate repeated passages, and cap total context tokens.
3. **Compaction / summarization & trimming:** Compact long histories or large tool outputs into concise key facts/summaries as sessions or loops grow.
4. **Abstention / grounding rules:** Explicitly instruct the model to rely on provided context and say when information is missing rather than guessing.

## 4. Practical example: Compressing a 3,000-token log dump into key facts
Suppose a log tool returns `120` lines of repeated health-check noise and `4` error lines:
* Passing all `120` noisy lines into every future agent step wastes context and obscures the `4` error lines.
* Filtering/summarizing down to the failing lines, timestamps, and error codes gives the next step high-signal context at a fraction of the token cost.

## 5. Context Engineering in RAG, Memory & Evals
* **Connects RAG, Short/Long-Term Memory & Tools:** Context engineering decides *how much* of each source enters the window and *how* it's formatted.
* **Measure context efficiency:** Track input token count per request/run, retrieval relevance, answer faithfulness, latency, and cost on your eval set.

## 6. Practical: Token-budgeted context assembler in Python
```python
def estimate_tokens(text: str) -> int:
    # Rough rule-of-thumb approximation (~4 chars per token for English/code); use a real tokenizer for exact counts
    return max(1, (len(text) + 3) // 4)

def assemble_context(
    system_rules: str,
    user_query: str,
    chunks: list[str],
    max_context_tokens: int = 300,
) -> dict:
    parts = [f"[SYSTEM]\n{system_rules.strip()}"]
    used = estimate_tokens(parts[0])

    selected_chunks = []
    seen = set()
    for ch in chunks:
        norm = ch.strip()
        if not norm or norm in seen:
            continue
        seen.add(norm)
        block = f"[EVIDENCE]\n{norm}"
        cost = estimate_tokens(block)
        if used + cost > max_context_tokens:
            continue
        parts.append(block)
        used += cost
        selected_chunks.append(norm)

    query_block = f"[USER_QUERY]\n{user_query.strip()}"
    parts.append(query_block)
    used += estimate_tokens(query_block)

    return {
        "prompt": "\n\n".join(parts),
        "estimated_tokens": used,
        "chunks_included": len(selected_chunks),
    }

ctx = assemble_context(
    system_rules="Answer only from EVIDENCE. Cite exact facts; say 'Not found in provided context' if missing.",
    user_query="What is the max retry count for webhooks?",
    chunks=[
        "Webhooks retry up to 5 times with exponential backoff.",
        "Webhooks retry up to 5 times with exponential backoff.",  # duplicate
        "TLS certificates are rotated automatically every 60 days.",
    ],
    max_context_tokens=150,
)
print("Estimated tokens:", ctx["estimated_tokens"], "| Chunks included:", ctx["chunks_included"])
print(ctx["prompt"])
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Context engineering is just a fancy buzzword for "prompting" | It covers curating, filtering, deduplicating, compressing, and budgeting *all* information entering the context window across retrieval, memory, tools, and turns |
| A larger context window means you don't need context engineering | Even with large context windows, irrelevant/conflicting text still costs money/latency and can hurt focus or accuracy |
| Stuffing every possible document and memory into context is safer | Irrelevant or contradictory context adds noise, wastes tokens, and can confuse grounding |
| Character count and token count are always identical | Token count depends on the tokenizer/text/code—use a tokenizer or conservative budget checks rather than guessing |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is context engineering and why does it matter in RAG and agent systems?** Context engineering is the systematic selection, structuring, compression, and token budgeting of information in the model's context window; it matters because model quality, latency, and token cost all depend heavily on signal-to-noise ratio and context size—especially across multi-step agent loops.
* **Q2. What are practical techniques for preventing context bloat in long agent runs?** Deduplicating retrieved chunks, setting token budgets/caps per source, summarizing/compacting older turns or large tool payloads, keeping concise working state, and pruning irrelevant history.
* **Q3. Why separate instructions from retrieved/external data inside the prompt?** Clear structure and data boundaries help the model distinguish authoritative rules from reference evidence and reduce risk of treating untrusted data as instructions.
* **Q4. How do you evaluate whether a context-engineering change helps?** Compare answer faithfulness/accuracy, input token usage, p95 latency, and cost per task across a golden evaluation dataset.

## 9. Test your understanding
1. What is the main goal of context engineering? *(Providing high-signal, relevant, well-structured context within token/latency budgets while minimizing noise and bloat.)*
2. Why is deduplicating chunks or compacting long tool outputs helpful? *(It saves input tokens, lowers cost/latency, and keeps important information from getting buried.)*
3. Does a big context window eliminate the need to curate context? *(No—noise, cost, and latency still matter.)*
4. What metrics should you check when changing how context is assembled? *(Answer accuracy/faithfulness, input tokens/cost, and latency.)*

**Key mental model:** Context engineering treats the context window as a high-value budget—curate signal, trim noise, deduplicate, and budget tokens across every step.
