---
title: "Temperature and Top-p in LLMs — From Basics to Practical Usage"
order: 106
subsection: "Area 01: LLM Foundations"
tags: [ai-roadmap, llm, area-01, concept-06]
---

# Temperature and Top-p in LLMs — From Basics to Practical Usage

**Temperature** and **Top-p** (nucleus sampling) are decoding parameters that control how an LLM selects the next token from its predicted probability distribution over the vocabulary.

Rather than always picking a single fixed word, sampling knobs let you tune between deterministic, focused outputs and more varied, exploratory phrasing.

## 1. Real-world example: Generating a SQL query vs. product taglines
Suppose you build an internal analytics & marketing tool:
* **SQL query generator:** You ask for `SELECT` queries over a Postgres orders table. A low setting (`temperature = 0.0` or low `top-p`) favors high-probability, consistent syntax and column names rather than creative variations.
* **Campaign tagline brainstormer:** You ask for 5 short taglines for a new fitness app. Slightly higher `temperature` (e.g., `0.7`) and moderate `top-p` (e.g., `0.9`) allow more varied word choices while staying on-topic.

## 2. Why do we need sampling controls?
At each step, a language model outputs **logits** across tens of thousands of vocabulary tokens, converted via softmax into probabilities:
* Always picking the single highest-probability token (**greedy decoding**) can feel repetitive or rigid on open-ended tasks.
* Sampling blindly across the entire long tail of rare tokens increases grammar slips, off-topic detours, or fabricated details.

## 3. How Temperature and Top-p work
* **Temperature ($T$):** Scales the logits before softmax.
  * Lower temperature (closer to `0`) sharpens the distribution toward top tokens, making outputs more deterministic and repeatable.
  * Higher temperature flattens probabilities across more options, increasing variety and randomness.
* **Top-p (Nucleus Sampling):** Keeps the smallest set of top-ranked tokens whose cumulative probability reaches $p$ (for example, `top_p = 0.9` keeps tokens making up the top `90%` of probability mass), and samples from that trimmed pool.

Many providers recommend adjusting **either** temperature **or** top-p rather than pushing both to extremes simultaneously, and some reasoning models restrict or ignore certain sampling parameters.

## 4. Practical example: Tuning reliability in an extraction pipeline
Imagine an invoice-parsing API extracting `vendor_name`, `total_amount`, and `currency` from receipts:
* Set `temperature = 0` (or very low) paired with strict schema validation so repeated runs on the same receipt return consistent field values.
* If a summarization feature produces overly dry or repetitive phrasing, test a modest temperature bump (e.g., `0.3–0.7`) on a fixed evaluation set and compare quality rather than guessing.

## 5. Temperature and Top-p in RAG & agent applications
* **Grounded RAG & tool calls:** Lower randomness helps the model stick closely to provided passages and emit clean, valid tool arguments instead of improvising ungrounded claims or malformed JSON.
* **Agent planning / reflection:** Moderate creativity can help brainstorm alternative search queries when an initial retrieval query returns zero results, while execution/tool steps benefit from crisp, reliable choices.

## 6. Practical: Simulate Temperature and Top-p sampling in NumPy
```bash
pip install numpy
```

```python
import numpy as np

rng = np.random.default_rng(42)
vocab = ["SELECT", "FROM", "WHERE", "JOIN", "BANANA", "POETRY"]
logits = np.array([3.2, 2.8, 2.1, 1.5, -2.5, -3.0])

def softmax(x):
    e = np.exp(x - np.max(x))
    return e / np.sum(e)

def top_p_sample(logits, temperature=0.7, top_p=0.9):
    temp = max(temperature, 1e-5)
    probs = softmax(logits / temp)
    order = np.argsort(-probs)
    sorted_probs = probs[order]
    cum_probs = np.cumsum(sorted_probs)

    # Keep at least the top token, plus tokens until cumulative mass >= top_p
    cutoff = np.searchsorted(cum_probs, top_p) + 1
    kept_indices = order[:cutoff]
    kept_probs = probs[kept_indices]
    kept_probs = kept_probs / np.sum(kept_probs)
    return vocab[rng.choice(kept_indices, p=kept_probs)]

low_temp_samples = [top_p_sample(logits, temperature=0.1, top_p=0.9) for _ in range(10)]
higher_temp_samples = [top_p_sample(logits, temperature=1.0, top_p=0.95) for _ in range(10)]

print("Low temp (0.1) samples:", low_temp_samples)
print("Higher temp (1.0) samples:", higher_temp_samples)
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| `temperature = 0` guarantees 100% identical outputs across every API call | Low temperature makes selection greedy/deterministic for a fixed distribution, but MoE routing, batching, or hardware variance can still cause minor differences |
| Higher temperature makes a model "smarter" | It increases diversity/randomness, not factual knowledge or reasoning accuracy |
| Top-p picks the single top $p$ tokens by count | It picks the smallest set of top tokens whose **cumulative probability** reaches $p$ |
| Temperature controls how many tokens the model generates | Output length is controlled by stop conditions, prompts, and max-token limits |
| You must always change both temperature and top-p together | Tuning one knob cleanly at a time is often easier to reason about and evaluate |

## 8. SDE2 / AI engineering interview questions
* **Q1. What does lowering temperature do to the next-token probability distribution?** It sharpens the distribution so high-probability tokens become even more dominant and low-probability tokens become unlikely.
* **Q2. How does Top-p (nucleus sampling) select candidate tokens?** It sorts tokens by probability and keeps the smallest prefix whose cumulative probability meets threshold `p`, then samples among those tokens.
* **Q3. Why do production extraction, classification, or tool-calling pipelines usually use low temperature?** Predictability and adherence to instructions/schemas matter more than creative variation.
* **Q4. Can a low-temperature model still hallucinate?** Yes—if the training distribution or prompt context lacks the answer or encourages guessing, even greedy selection can pick a plausible-sounding but false token.

## 9. Test your understanding
1. For deterministic SQL generation or JSON extraction, do you typically want high or low temperature? *(Low temperature.)*
2. If `top_p = 0.8`, does the model always sample from a fixed number of tokens like 8? *(No—it takes the smallest set of top tokens whose cumulative probability reaches 0.8.)*
3. Does increasing temperature guarantee fewer factual errors? *(No—more randomness can increase off-target or inaccurate tokens.)*
4. How should you verify whether a temperature/top-p change helps your app? *(Measure on an evaluation dataset rather than relying on one-off impressions.)*

**Key mental model:** Temperature and Top-p shape how probabilities are sharpened and filtered when picking the next token—trading repeatability against variety.
