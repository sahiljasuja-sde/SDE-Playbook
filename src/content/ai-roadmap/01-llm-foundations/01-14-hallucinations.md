---
title: "Hallucinations in LLMs — From Basics to Practical Usage"
order: 114
subsection: "Area 01: LLM Foundations"
tags: [ai-roadmap, llm, area-01, concept-14]
---

# Hallucinations in LLMs — From Basics to Practical Usage

**Hallucinations** occur when an LLM generates confident, fluent, yet factually wrong, unsupported, or fabricated information—such as inventing non-existent API parameters, misquoting policy limits, or making up citations.

Because LLMs predict plausible next tokens based on statistical patterns rather than querying a verified database of truth, fluency does not guarantee accuracy.

## 1. Real-world example: Inventing a refund SLA
Suppose a user asks a customer-support bot:
`What is the refund SLA for electronics bought during a flash sale?`

If the policy for flash-sale electronics isn't in the prompt/context—or isn't clearly stated—a model might answer smoothly:
`Flash-sale electronics are eligible for a 30-day no-questions-asked refund with free return pickup.`
If the real policy is `7-day replacement only for manufacturing defects`, that confident answer creates real customer trust and support problems.

## 2. Why do LLMs hallucinate?
* **Probabilistic next-token prediction:** The model outputs high-probability continuations that sound convincing even when exact facts aren't present in its weights or prompt.
* **Missing or ambiguous context:** When the prompt omits key facts or leaves room for guesswork, models often fill in plausible-sounding details.
* **Over-broad or forced answering:** Prompts that pressure the model to always give a neat answer without permission to abstain encourage guessing.

## 3. Practical ways to reduce hallucinations
1. **Grounding (RAG / verified context):** Supply relevant, authoritative source passages directly in the prompt instead of relying on memory for private, recent, or domain-specific facts.
2. **Citations:** Require the model to tie claims to specific provided sources/IDs so users and reviewers can verify them.
3. **Permission to abstain (`"I don't know"`):** Explicitly instruct the model to say it doesn't know when the provided context doesn't answer the question—and test abstention on unanswerable questions in your evals.
4. **Tool calls & structured checks:** For live state, math, or external records, fetch data via tools/APIs rather than guessing.

## 4. Practical example: Grounded RAG with explicit abstention
Suppose your internal engineering docs do **not** mention a rate limit for `/v2/exports`:
* **Weak prompt:** `"Answer the user's question about API rate limits."` $\rightarrow$ might invent a number like `100 req/min`.
* **Grounded prompt:** `"Answer ONLY using the provided context. If the answer is not explicitly in the context, reply: 'I don't know based on the provided documentation.' Include the [source_id] for every claim."` $\rightarrow$ cleanly abstains instead of fabricating a limit.

## 5. Hallucinations in RAG & agent applications
* **RAG faithfulness:** Even when relevant chunks are retrieved, the model can still extrapolate beyond them—measure **faithfulness / groundedness** in evals to catch unsupported claims.
* **Agent tool hallucinations:** An agent might pass a made-up `user_id` or invent a non-existent tool/argument—validate tool names and arguments against strict schemas before execution.

## 6. Practical: Guardrail helper checking citations/abstention behavior in Python
```python
def evaluate_grounded_response(answer: str, has_supporting_context: bool) -> dict:
    abstained = "i don't know" in answer.lower()
    has_citation = "[" in answer and "]" in answer

    if not has_supporting_context:
        return {
            "passed": abstained,
            "reason": "Expected abstention when no supporting context exists.",
        }

    return {
        "passed": (not abstained) and has_citation,
        "reason": "Expected grounded answer with source citation tag.",
    }

print(evaluate_grounded_response("I don't know based on the provided docs.", False))
print(evaluate_grounded_response("Retries use 2s backoff [doc_4].", True))
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Confident tone means the answer is accurate | LLMs can sound completely confident while stating false or made-up claims |
| Using a larger model eliminates hallucinations completely | Larger models often reduce some errors, but can still hallucinate without grounding and verification |
| Adding RAG makes hallucinations impossible | Poor retrieval, noisy chunks, or weak grounding instructions can still produce ungrounded answers |
| Telling the model "do not lie" is enough on its own | Combining retrieval, citations, abstention rules, schemas, and evals is much more reliable |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is an LLM hallucination and why does it happen?** It is a fluent, plausible-sounding but factually wrong or unsupported output; it happens because models predict statistically likely tokens rather than verifying truth against an authoritative source.
* **Q2. What are three practical techniques to reduce hallucinations in an app?** Grounding with relevant retrieved context (RAG), requiring source citations, and giving explicit permission to say `"I don't know"` when evidence is missing (plus tool/schema validation).
* **Q3. Why is allowing the model to say `"I don't know"` important?** Forcing an answer when facts are absent pushes the model to guess; safe abstention avoids misleading users.
* **Q4. How do you measure hallucinations in production/evals?** Track **faithfulness / groundedness** (whether claims are backed by retrieved context), test unanswerable/out-of-context edge cases, and review real user error cases.

## 9. Test your understanding
1. Does high fluency or confidence prove an LLM answer is factually correct? *(No.)*
2. Which practice helps most when context lacks the answer to a question? *(Grounding + explicit permission to say "I don't know".)*
3. Can a RAG system still hallucinate? *(Yes—if context is missing, misleading, or not strictly grounded/cited.)*
4. Why should tool arguments be validated before execution in agents? *(To catch hallucinated IDs, invalid types, or disallowed parameters.)*

**Key mental model:** LLMs generate plausible continuations, not verified facts—reduce hallucinations with grounding, citations, permission to say "I don't know," validation, and evals.
