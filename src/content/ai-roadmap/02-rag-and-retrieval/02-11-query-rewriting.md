---
title: "Query Rewriting in RAG — From Basics to Practical Usage"
order: 211
subsection: "Area 02: Retrieval-Augmented Generation"
tags: [ai-roadmap, rag, area-02, concept-11]
---

# Query Rewriting in RAG — From Basics to Practical Usage

**Query rewriting** uses an LLM (or rule/expansion step) to rephrase, clarify, expand, or decompose a user's raw question before searching your retriever—helping bridge conversational shorthand, ambiguity, pronouns, or sparse phrasing against indexed document language.

Users often ask follow-up or casual questions like *"What happens if that times out after 30s?"* or *"How do I scale that up?"*—which lack standalone search terms until rewritten into a self-contained retrieval query.

## 1. Real-world example: Resolving follow-up questions in a multi-turn chat
Suppose a user's chat history is:
* **Turn 1 (User):** `"How do I set up webhook signature verification in our billing service?"`
* **Turn 2 (User):** `"What if the timestamp header is older than 5 minutes?"`

If you send `"What if the timestamp header is older than 5 minutes?"` directly into vector/BM25 search, `"the timestamp header"` is underspecified. A query rewriter turns it into:
`billing service webhook signature verification replay protection stale timestamp tolerance 5 minutes`

That rewritten query carries rich domain terms that match the exact webhook security section in your documentation.

## 2. Why query rewriting improves retrieval in real apps
* **Follow-up & coreference resolution:** Turns pronouns/references (`"it"`, `"that config"`, `"the previous step"`) into explicit entities from conversation context.
* **Vocabulary & phrasing alignment:** Users often use everyday or problem-oriented words while docs use specific technical terms; rewriting can expand or clarify intent without altering the user's actual question.
* **Ambiguity cleanup:** Short or vague queries can be sharpened into clear search terms before hitting vector and keyword indexes.

## 3. How query rewriting works and key trade-offs
1. **Input:** Current user query + optional recent conversation turns / domain context.
2. **Rewrite step:** A fast model rewrites the query into one (or a few) search-friendly queries—keeping constraints/filters intact and **not** inventing facts that weren't asked.
3. **Trade-offs to watch:**
   * **Extra LLM call = added latency & cost:** Rewriting adds a model round-trip before retrieval, so benchmark p95 latency and token cost on your workload.
   * **Over-rewriting / drift risk:** A poorly prompted rewriter can distort the user's intent or add unrelated buzzwords that hurt precision—always evaluate on your golden set.

## 4. Practical example: Keeping exact error codes & constraints intact
Suppose a user asks:
`Why does POST /v2/refunds return 409 when retrying with the same idempotency_key?`

A good rewriter preserves exact identifiers (`POST /v2/refunds`, `409`, `idempotency_key`) rather than paraphrasing `409` away into generic `"conflict error"`. Keeping exact codes and identifiers intact is especially important when feeding hybrid/BM25 search.

## 5. Query rewriting in RAG & agent applications
* **Multi-turn RAG & agent search:** Essential when users ask iterative questions over docs or tool outputs where context lives in earlier turns.
* **Measure before keeping:** Compare retrieval `Recall@k`, answer quality, latency, and cost with vs. without query rewriting on your evaluation suite.

## 6. Practical: Build a standalone query-rewriting prompt & helper in Python
```python
def build_query_rewrite_prompt(recent_history: list[tuple[str, str]], current_query: str) -> str:
    history_lines = "\n".join(f"{role.upper()}: {msg}" for role, msg in recent_history[-4:])
    return (
        "Rewrite the user's latest question into a clear, self-contained search query "
        "for retrieving relevant technical documentation.\n"
        "Rules:\n"
        "- Resolve pronouns and references using recent conversation context.\n"
        "- Preserve exact error codes, endpoint paths, identifiers, and constraints.\n"
        "- Do not invent new requirements or answer the question.\n"
        "- Output only the rewritten search query.\n\n"
        f"Recent conversation:\n{history_lines}\n\n"
        f"Latest question:\n{current_query}\n\n"
        "Rewritten search query:"
    )

history = [
    ("user", "How do we configure rate limits per API key?"),
    ("assistant", "Rate limits are configured in the API gateway policy per key or tier."),
]
prompt = build_query_rewrite_prompt(history, "What happens when a client exceeds that quota?")
print(prompt)
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Query rewriting answers the user's question directly | It rewrites the *search query* to improve retrieval; the main RAG generator still answers using retrieved chunks |
| Query rewriting always improves every single query | On already clear, self-contained queries, rewriting can add latency/cost or occasionally drift—measure on evals |
| Rewriting should strip out exact error codes or identifiers | Keep exact codes, names, and IDs—especially when using BM25 or hybrid search |
| Query rewriting replaces good chunking and embeddings | A rewritten query still relies on clean chunks, good embeddings/hybrid retrieval, and grounded generation |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is query rewriting in RAG and when is it most helpful?** It rephrases or expands a user's query before retrieval to make it self-contained—especially helpful in multi-turn conversations with follow-up pronouns/references or terse/ambiguous queries.
* **Q2. What trade-offs should you consider when adding an LLM-based query rewriter?** Added latency and token cost from the extra model call, plus potential intent drift or over-expansion if the rewrite prompt is poorly constrained.
* **Q3. How do you ensure query rewriting doesn't hurt exact keyword/BM25 matches?** Instruct the rewriter to preserve exact identifiers, error codes, product names, and constraints, and validate retrieval metrics (`Recall@k`) on a test set.
* **Q4. How does query rewriting differ from HyDE?** Query rewriting rephrases/clarifies the user's question into a better search query, whereas HyDE generates a *hypothetical answer* to the question and embeds that hypothetical answer to search for similar passages.

## 9. Test your understanding
1. Why is query rewriting useful in multi-turn chat RAG? *(It resolves references like "that" or "it" from prior turns into a standalone search query.)*
2. What are two practical trade-offs of LLM query rewriting? *(Extra latency/token cost and possible query drift if over-rewritten.)*
3. Should a rewriter drop exact error codes like `ERR_TIMEOUT_504`? *(No—preserve exact codes and identifiers.)*
4. How should you validate whether query rewriting helps your pipeline? *(Test `Recall@k`, answer quality, latency, and cost on your eval set.)*

**Key mental model:** Query rewriting turns conversational or underspecified questions into sharp, self-contained search queries—keep exact terms intact and verify gains against latency and cost on evals.
