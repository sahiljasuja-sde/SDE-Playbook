---
title: "Tokenization in LLMs — From Basics to Practical Usage"
order: 101
subsection: "Area 01: LLM Foundations"
tags: [ai-roadmap, llm, area-01, concept-01]
---

# Tokenization in LLMs — From Basics to Practical Usage

Tokenization is the process of converting text into smaller units called **tokens**, which an LLM can understand and process.

An LLM does not directly read sentences like humans do. Before processing your input, it converts the text into a sequence of tokens, and then converts those tokens into numerical IDs.

## 1. Real-world example: Talking to ChatGPT
Suppose you ask:
`Explain how a payment gateway works.`

You see one sentence. But internally, the LLM processes something closer to this:

* **Step 1: Your input** — `Explain how a payment gateway works.`
* **Step 2: Tokenization** — The tokenizer breaks the sentence into smaller units (illustrative segmentation, not guaranteed exact tokens for a specific model):
  `Explain` | ` how` | ` a` | ` payment` | ` gate` | `way` | ` works` | `.`
* **Step 3: Token IDs** — Each token is mapped to a numerical ID:
  `[18421, 949, 264, 3418, 1280, 1466, 3785, 13]` *(illustrative IDs)*
* **Step 4: Embeddings** — Each token ID is mapped to a vector of numbers representing a learned numerical representation:
  `[0.21, -0.43, 0.81, 0.12, ...]` *(illustrative vector)*
* **Step 5: Transformer** — The model processes these vectors using attention and neural network layers to understand context and predict what comes next.
* **Step 6: Output generation** — The model predicts output tokens one at a time, which are decoded back into readable text.

## 2. Why doesn't an LLM tokenize by words?
Language contains common words, rare words, technical terminology, multiple languages, programming code, numbers, and symbols.

Consider these related forms:
* `play`
* `playing`
* `played`
* `player`
* `playfulness`

A tokenizer can reuse smaller common pieces rather than needing a separate vocabulary entry for every possible word or inflection:
`playing` $\rightarrow$ `play` + `ing` *(illustrative subword split)*

## 3. How does tokenization actually work?
One widely used family of approaches is **Byte Pair Encoding (BPE)**.

Imagine a training corpus containing `play`, `playing`, `played`, `player`:
1. Start with base units (characters or bytes).
2. Count frequent adjacent pairs and merge the most frequent pair into a new token (`p + l + a + y` $\rightarrow$ `play`, `i + n + g` $\rightarrow$ `ing`).
3. Repeat until reaching the target vocabulary size.

Modern models also use other subword/byte-level algorithms (such as SentencePiece / Unigram or tiktoken BPE variants), and different models use different vocabularies.

## 4. Practical example: Why tokens matter in an LLM application
Suppose you build an e-commerce support assistant and receive:
`Where is my order #123456?`

Your prompt includes system instructions, customer question, and order status (`Shipped`, `Expected delivery: December 5`).

### A. API cost depends on tokens
Assume hypothetical pricing of `$2.00 / 1M` input tokens and `$8.00 / 1M` output tokens for `1,000` input tokens and `200` output tokens:

$$\text{Cost} = \frac{1000 \times 2}{1,000,000} + \frac{200 \times 8}{1,000,000} = \$0.002 + \$0.0016 = \$0.0036$$

### B. Context window depends on tokens
Suppose a model has a `128K` context window and you send:
* System instructions: `2,000` tokens
* Conversation history: `20,000` tokens
* Retrieved documents: `90,000` tokens
* Current question: `1,000` tokens

$$\text{Total Input} = 2,000 + 20,000 + 90,000 + 1,000 = 113,000\text{ tokens}$$

Only `15,000` tokens remain before hitting the `128K` limit (before reserving space for output tokens).

### C. Token count affects latency
Larger inputs mean more prefill computation, and more output tokens mean more autoregressive decoding steps—increasing latency and cost alongside model size, hardware, batching, and caching.

## 5. Tokenization in RAG applications
When indexing a 100-page technical PDF for RAG:
1. **Chunking:** Split by token count (e.g., `500` tokens with `50` tokens overlap—illustrative values) so chunks fit cleanly into embedding models and context windows.
2. **Prompt construction:** Keep retrieved chunks + system prompt + query within the model's context budget.

Tokenization converts text into token IDs; **embeddings** map token IDs/text into dense vectors for similarity search or model input.

## 6. Practical: Count tokens using Python
```bash
pip install tiktoken
```

```python
import tiktoken

text = "Explain how a payment gateway works."
encoding = tiktoken.get_encoding("cl100k_base")

tokens = encoding.encode(text)
print("Token IDs:", tokens)
print("Token count:", len(tokens))
print("Decoded text:", encoding.decode(tokens))
```
*(Use the tokenizer encoding matching your target model; `cl100k_base` is not universal across all models.)*

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| One word equals one token | A word can split into multiple tokens, or a token can span spaces/punctuation |
| One character equals one token | Not necessarily; subword/byte merges vary |
| Every model uses the same tokenizer | Different models/families use different tokenizers and vocabularies |
| Tokenization understands meaning | Tokenization segments text into IDs; semantic reasoning happens in the model |
| Embeddings and tokens are the same | Token IDs are integer vocabulary indices; embeddings are learned vectors |
| More tokens always mean better answers | Irrelevant or noisy context can degrade accuracy and raise cost/latency |

## 8. SDE2 / AI engineering interview questions
* **Q1. Why do LLMs use subword tokens instead of full words?** They handle rare words, new terms, code, numbers, and multiple languages cleanly without an unbounded vocabulary.
* **Q2. What happens if input exceeds the context window?** The API may reject the request or your application/framework may truncate or compact context.
* **Q3. Why does tokenization matter in RAG?** It controls chunk sizes, prevents context overflow, and helps estimate prompt cost.
* **Q4. Why do different models count tokens differently for the same text?** Different tokenizer algorithms and vocabulary merges produce different token splits.
* **Q5. Does tokenization apply to outputs too?** Yes; the model emits token IDs that are decoded back into text and billed as output tokens.

## 9. Test your understanding
1. What is the primary job of tokenization? *(Convert text into token units/IDs—not embeddings or semantic understanding.)*
2. Does a 12-character word always have 3 tokens? *(No—it depends on the tokenizer and vocabulary.)*
3. Why use token-based chunk sizes in RAG? *(To control chunk size and stay within context-window and prompt limits.)*
4. What is an embedding? *(A learned numerical vector representation, not a raw token ID.)*

**Key mental model:** Tokenization is the conversion boundary between raw text and numerical token IDs that governs context limits, cost, and latency—without itself understanding meaning.
