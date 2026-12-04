---
title: "Context Windows in LLMs — From Basics to Practical Usage"
order: 104
subsection: "Area 01: LLM Foundations"
tags: [ai-roadmap, llm, area-01, concept-04]
---

# Context Windows in LLMs — From Basics to Practical Usage

A **context window** is the maximum number of tokens (input prompt + generated output) a model can process in a single call.

Think of it as the model's working memory for one request: anything outside that window isn't directly visible in that call.

## 1. Real-world example: Debugging a failing microservice
Suppose an engineer pastes stack traces, Kubernetes logs, and a 600-line C++ file into an LLM to diagnose a crash:
* If the combined prompt + expected response is `45,000` tokens and the model's context window is `128,000` tokens, everything fits in one call.
* If a multi-hour log dump + 20 files totals `250,000` tokens on a `128K` model, the request exceeds the limit unless trimmed, summarized, or retrieved selectively.

## 2. Why context windows have limits
* **Memory & compute growth:** Storing keys/values and computing attention across very long sequences increases memory footprint and latency.
* **Quality degradation at extreme length:** Even when a model *accepts* a large token count, accuracy on specific needle details in long contexts can drop compared to concise, relevant context.

## 3. How context budget works in practice
A context window is shared between **input tokens** and **output tokens** (and sometimes reasoning/thinking tokens on reasoning models):

$$\text{Input Tokens} + \text{Max Output Tokens} \le \text{Context Window}$$

If your context window is `32,768` tokens and your prompt already uses `31,500` tokens, you can generate at most `1,268` output tokens in that call.

## 4. Practical example: Multi-turn chat + RAG + tools
Imagine a customer support assistant with a `64,000`-token context limit:
* System prompt + tool definitions: `2,500` tokens
* 15 turns of chat history: `12,000` tokens
* Top-8 retrieved policy chunks: `6,000` tokens
* User query: `500` tokens
* Reserved output budget: `2,000` tokens

$$\text{Used / Reserved} = 2,500 + 12,000 + 6,000 + 500 + 2,000 = 23,000\text{ tokens}$$

Remaining headroom is `41,000` tokens. Without managing chat history or chunk count, long conversations and big tool outputs would steadily eat this budget and raise per-turn cost.

## 5. Context windows in RAG & agent applications
* **Don't rely on huge windows as a substitute for retrieval:** Sending whole books or 50 documents on every query wastes money and latency and increases noise. Retrieve targeted chunks first.
* **Compact old agent turns:** Long agent trajectories with verbose JSON tool outputs can bloat context quickly; summarize or prune older tool payloads while keeping key state/decisions.

## 6. Practical: Check prompt token budget against a context limit in Python
```bash
pip install tiktoken
```

```python
import tiktoken

enc = tiktoken.get_encoding("cl100k_base")
context_limit = 16384
max_output_tokens = 1024

system_prompt = "You are a concise backend troubleshooting assistant."
retrieved_docs = "Doc 1: Retry with exponential backoff and jitter.\n" * 200
user_query = "Why am I seeing 429 rate limit spikes during traffic bursts?"

used_input_tokens = (
    len(enc.encode(system_prompt))
    + len(enc.encode(retrieved_docs))
    + len(enc.encode(user_query))
)
allowed_input_budget = context_limit - max_output_tokens

print("Input tokens:", used_input_tokens)
print("Allowed input budget:", allowed_input_budget)
print("Fits in budget?:", used_input_tokens <= allowed_input_budget)
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Context window size equals long-term memory | Context is per-call working memory; cross-session memory requires external storage |
| Input tokens can use 100% of the context window and still get a long answer | Output tokens share the same window limit |
| A 1M-token context window makes RAG obsolete | Retrieval still reduces cost, latency, and irrelevant context noise |
| Context window is measured in words or characters | It is measured in tokens, which vary by tokenizer and content type |
| Every token inside a huge prompt gets equal attention precision | Long or noisy contexts can reduce retrieval/reasoning precision |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is the difference between a model's context window and persistent memory?** A context window is the token limit of a single model invocation; persistent memory stores facts/state externally (DB, vector store, session store) and injects only what is needed.
* **Q2. How do you handle a conversation or document set larger than the context window?** Use retrieval (RAG), sliding-window truncation, summarization/compaction, or chunked/map-reduce processing.
* **Q3. Why should you reserve output tokens when checking if a prompt fits?** Because both input and generated output tokens count toward the context window limit.
* **Q4. Why can stuffing a huge context window hurt response quality?** Extra irrelevant tokens increase distraction/noise, latency, and cost.

## 9. Test your understanding
1. Does the context window apply to input only, or input + output combined? *(Input + output combined.)*
2. If context limit is `8,192` and prompt is `7,800` tokens, what is the max output possible? *(At most `392` tokens.)*
3. Where should durable facts across user sessions live? *(In an external store/database/memory layer, not solely inside the prompt.)*
4. Why still use RAG when a model has a large context window? *(Lower cost, lower latency, and better signal-to-noise ratio.)*

**Key mental model:** The context window is a finite per-request token budget shared by inputs and outputs—manage it deliberately with retrieval, trimming, and compaction.
