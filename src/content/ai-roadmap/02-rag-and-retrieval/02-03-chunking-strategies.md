---
title: "Chunking Strategies in RAG — From Basics to Practical Usage"
order: 203
subsection: "Area 02: Retrieval-Augmented Generation"
tags: [ai-roadmap, rag, area-02, concept-03]
---

# Chunking Strategies in RAG — From Basics to Practical Usage

**Chunking** is the process of splitting source documents (PDFs, markdown docs, code, tickets, web pages) into smaller pieces (**chunks**) before embedding and indexing them for retrieval.

How you chunk directly determines whether retrieval pulls back a crisp, self-contained answer or a fragmented, noisy snippet.

## 1. Real-world example: Indexing a 60-page engineering runbook
Suppose your runbook has a section titled **Rate Limiting & Retry Backoff** containing:
* A `3`-line overview of `429` responses,
* A `12`-line explanation of exponential backoff + jitter, and
* A config table showing `max_retries = 3` and `base_delay_ms = 200`.

If you embed the entire `60`-page document as one giant vector, its embedding blurs dozens of unrelated topics together. If you split into tiny `30`-character fragments, a chunk might cut right across `max_retries =` and `3`, losing context. Well-sized chunks keep coherent ideas together so retrieval finds the exact right passage.

## 2. Why chunking matters so much in RAG
* **Embedding focus:** A dense vector compresses the meaning of a chunk; overly huge chunks dilute focus across many topics, while overly tiny chunks lack surrounding context.
* **Context window & cost control:** Passing only relevant chunks—rather than full multi-megabyte files—keeps prompts focused, cheaper, and faster.
* **Precision & recall trade-off:** Chunk size and overlap affect whether the retriever finds the exact passage (`Recall@k`) and avoids dragging in unrelated clutter (`Context Precision`).

## 3. Common chunking approaches
1. **Fixed-size token/character chunking with overlap:** Splits text into chunks of target size (e.g., `300–600` tokens—illustrative range) with a small overlap (e.g., `10–15%`) so sentences/ideas spanning a boundary aren't abruptly severed.
2. **Structure-aware / recursive splitting:** Splits along natural boundaries first—headings, paragraphs, sections, code blocks, or sentences—falling back to size limits when a section is too big.
3. **Semantic / document-aware chunking:** Respects document structure (like markdown headers, tables, or sections) so related lines stay grouped together.

There is no single magic chunk size for every corpus—test chunking choices against real questions using retrieval metrics (`Recall@k`).

## 4. Practical example: Avoiding split tables and cut sentences
Suppose a pricing table lists plan tiers and token quotas across rows:
* Splitting blindly mid-table can separate a row's price from its tier name.
* Keeping headings/tables/sections intact or including overlap preserves meaning so the LLM doesn't misread which tier has which quota.

## 5. Chunking in RAG & agent applications
* **Token-based sizing:** Measuring chunk size in tokens (matching your tokenizer/embedding model limits) is more predictable than raw character counts.
* **Pairs with Parent-Child & Contextual Retrieval:** Once basic chunking works, parent-child chunking and contextual notes can further improve precision and context completeness.

## 6. Practical: Token-aware chunking with overlap in Python
```bash
pip install tiktoken
```

```python
import tiktoken

enc = tiktoken.get_encoding("cl100k_base")

def chunk_text_by_tokens(text: str, chunk_size: int = 80, overlap: int = 15) -> list[str]:
    assert 0 <= overlap < chunk_size, "overlap must be smaller than chunk_size"
    token_ids = enc.encode(text)
    chunks = []
    step = chunk_size - overlap

    for start in range(0, len(token_ids), step):
        window = token_ids[start : start + chunk_size]
        if not window:
            break
        chunks.append(enc.decode(window))
        if start + chunk_size >= len(token_ids):
            break
    return chunks

sample_doc = (
    "Idempotency keys prevent duplicate charges when a client retries a failed request. "
    "Store the idempotency key alongside the request hash and response status in durable storage. "
    "If a retry arrives with the same key and matching payload, return the saved result safely. "
    "If the same key arrives with a different payload, reject with a conflict error."
)

parts = chunk_text_by_tokens(sample_doc, chunk_size=25, overlap=5)
print("Total chunks:", len(parts))
for i, p in enumerate(parts, 1):
    print(f"--- Chunk {i} ---\n{p}")
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| One chunk size works best for every document type | PDFs, code, chat logs, and tables have different structure; test on your dataset |
| Huge overlap (e.g., 80%) is always better | Excessive overlap multiplies chunk count, storage, embedding cost, and duplicate context |
| Zero overlap never loses boundary context | Cutting right through a sentence or rule can split key context across two chunks |
| Chunking only affects storage, not answer quality | Poor chunking directly hurts retrieval recall/precision and increases hallucinations |

## 8. SDE2 / AI engineering interview questions
* **Q1. Why do we chunk documents in a RAG system instead of indexing whole documents as single vectors?** Whole documents are too large/broad for precise semantic retrieval and can exceed context budgets or introduce noise; smaller chunks improve retrieval specificity and token efficiency.
* **Q2. What is chunk overlap and why is it used?** Overlap repeats a small number of tokens/characters at chunk boundaries so context spanning a split isn't completely lost across adjacent chunks.
* **Q3. How do structure-aware chunking and fixed-size chunking differ?** Fixed-size chunking splits strictly by token/character count, whereas structure-aware chunking respects natural boundaries like headings, paragraphs, or sections before splitting oversized blocks.
* **Q4. How do you choose the right chunk size and overlap for a RAG project?** Experiment on a representative evaluation set with retrieval metrics (such as `Recall@k`) and end-to-end answer accuracy.

## 9. Test your understanding
1. What happens if chunks are way too large for a multi-topic document? *(Their embeddings become less specific and they consume more prompt tokens.)*
2. What does chunk overlap help preserve? *(Context near chunk boundaries across consecutive chunks.)*
3. Should `overlap` ever be greater than or equal to `chunk_size`? *(No—`step = chunk_size - overlap` must stay positive so chunking progresses.)*
4. How should you validate a chunking change? *(Measure retrieval and answer quality on your eval test set.)*

**Key mental model:** Chunking shapes what unit of meaning your retriever can find—align chunking with document structure and token budgets, and validate with evals.
