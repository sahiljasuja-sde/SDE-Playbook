---
title: "Prompt Caching in LLMs — From Basics to Practical Usage"
order: 112
subsection: "Area 01: LLM Foundations"
tags: [ai-roadmap, llm, area-01, concept-12]
---

# Prompt Caching in LLMs — From Basics to Practical Usage

**Prompt caching** reuses previously processed prompt computations (such as KV/prefix states for a static prefix) across requests that share the same starting tokens—cutting input token cost and lowering latency on repeated prefixes.

Instead of recomputing the exact same long system instructions, reference manual, or document prefix on every call, the provider reuses cached prefix work when supported.

## 1. Real-world example: Chatting over a 50-page API handbook
Suppose a developer asks `25` follow-up questions in a session against a `30,000`-token API handbook placed at the start of the prompt, followed by a `15,000`-token conversation history and a `100`-token question:
* **Without prompt caching:** Every single one of the `25` questions re-processes the `30,000`-token handbook prefix from scratch.
* **With prompt caching:** Once the `30,000`-token prefix is cached, subsequent requests sharing that exact prefix reuse the cached prefix computation—reducing latency and lowering cached input token cost.

## 2. Why prompt caching works best with stable prefixes
Prompt caching typically matches prefixes **from the beginning of the prompt** up to the first point where tokens differ:
* Put **static content first** (system rules, stable tool schemas, shared reference docs).
* Put **dynamic content later** (per-user variables, current timestamp, changing user query, rolling chat history) so you don't bust the cache prefix unnecessarily.

## 3. Key trade-offs and operational realities
* **Cost & latency savings vs. cache write/TTL rules:** Cached input tokens are generally cheaper than uncached input tokens (while writing a cache entry or hitting TTL expiration may have specific rules depending on provider).
* **Exact prefix match sensitivity:** Changing a single character or timestamp near the start of the prefix invalidates the cached prefix from that point onward.
* **TTL & eviction:** Caches expire after a time-to-live (TTL) of inactivity or get evicted under load, so caching speeds up repeated traffic within active windows rather than guaranteeing an infinite cache hit.

## 4. Practical example: Ordering prompt blocks for higher hit rates
Suppose you build a code assistant with:
* `System prompt + coding standards` (`1,500` tokens)
* `Repository architecture overview` (`8,000` tokens)
* `Current request timestamp: 2026-12-03 19:17:00`
* `User question` (`120` tokens)

If you place `Current request timestamp` **before** the `8,000`-token repository overview, the prefix changes every second and misses the cache on the overview. Placing static instructions and static context **before** dynamic timestamps and user inputs preserves the prefix hit.

## 5. Prompt caching in RAG & agent applications
* **Shared corpus / system instructions:** Keep stable instructions and shared reference context at the top of the prompt so repeated queries against the same instructions benefit.
* **Agent loops:** In multi-step tool loops, keeping static system instructions and tool definitions fixed at the front helps as new turns append to the end.

## 6. Practical: Structure prompts with static prefix first in Python
```python
def assemble_cache_friendly_prompt(
    static_system_and_docs: str,
    dynamic_user_context: str,
    question: str,
) -> list[dict]:
    # Keep static/shared prefix first; append per-request/dynamic context after
    return [
        {"role": "system", "content": static_system_and_docs},
        {
            "role": "user",
            "content": f"{dynamic_user_context}\n\nQuestion:\n{question}",
        },
    ]

static_prefix = "You are a systems engineering assistant.\n" + ("Reference spec line.\n" * 100)
msgs = assemble_cache_friendly_prompt(
    static_system_and_docs=static_prefix,
    dynamic_user_context="Session: s-42 | Mode: debug",
    question="Why did the worker retry twice?",
)
print("Message count:", len(msgs))
print("Static prefix length (chars):", len(msgs[0]["content"]))
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Prompt caching matches similar or paraphrased prompts anywhere in the text | Prefix caching relies on matching prompt prefixes from the start (not semantic similarity) |
| Putting dynamic timestamps at the very top of a prompt doesn't hurt caching | Changing tokens early in the prompt breaks prefix reuse from that point onward |
| Prompt caching is 100% guaranteed on every request | Caches have TTLs, minimum token thresholds, and eviction policies depending on the provider |
| Prompt caching reduces output token generation cost | It applies to reusable prompt prefix input computation, not newly generated output tokens |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is prompt caching and how does it improve LLM apps?** It reuses cached computation for repeated prompt prefixes across calls, reducing prefill latency and lowering input token cost when cache hits occur.
* **Q2. How should you order sections of a prompt to maximize prompt cache hits?** Place static system instructions, stable schemas, and shared reference context at the beginning, and place dynamic per-request inputs or changing history later.
* **Q3. What happens if you edit a word in the middle of a cached prompt prefix?** The prefix matches only up to the point of change, so tokens from that point onward are not reused from that cache prefix.
* **Q4. Why is prompt caching especially helpful in multi-turn chats or repeated document Q&A?** Because large shared context/instructions stay identical across turns while only the latest message/query changes.

## 9. Test your understanding
1. Where in a prompt should static instructions go for prefix caching? *(At the beginning, before changing/dynamic content.)*
2. Does prompt caching work by semantic meaning or token prefix match? *(Token prefix match.)*
3. Can a cache miss happen due to TTL expiration or changing an earlier token? *(Yes.)*
4. Does prompt caching replace the need to keep prompts concise? *(No—shorter prompts still save tokens on cache misses and reduce context clutter.)*

**Key mental model:** Prompt caching saves latency and input cost on repeated prefixes—keep shared content stable at the front and dynamic inputs toward the end.
