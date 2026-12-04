---
title: "Few-Shot Prompting in LLMs — From Basics to Practical Usage"
order: 108
subsection: "Area 01: LLM Foundations"
tags: [ai-roadmap, llm, area-01, concept-08]
---

# Few-Shot Prompting in LLMs — From Basics to Practical Usage

**Few-shot prompting** provides a small number of worked input-output examples (typically `2–5` examples) inside the prompt so the model sees the exact pattern, formatting, and edge-case handling you want before answering the real input.

Instead of only *describing* a format in abstract prose, you *show* concrete examples of how inputs map to outputs.

## 1. Real-world example: Normalizing messy support tags
Suppose you want to classify incoming support messages into clean categories and urgency levels:
* **Zero-shot (instructions only):** *"Classify this ticket into category and severity."* — might return inconsistent labels like `High`, `P1`, `Urgent`, or extra commentary.
* **Few-shot (3 worked examples + target ticket):**
  * Input: `"Checkout button spins forever on iOS app"` $\rightarrow$ `{"category": "checkout_bug", "severity": "high"}`
  * Input: `"Can I change my registered email address?"` $\rightarrow$ `{"category": "account_settings", "severity": "low"}`
  * Input: `"Double charged Rs 2,499 on debit card"` $\rightarrow$ `{"category": "billing_duplicate_charge", "severity": "high"}`
  * Target Input: `"Refund status says initiated for 6 days"` $\rightarrow$ model follows the exact JSON key and label style.

## 2. Why few-shot prompting works well
* **Shows format and nuance simultaneously:** Examples demonstrate tone, exact field names, label conventions, and how ambiguous cases are handled.
* **Reduces trial-and-error guessing:** A model can infer subtle pattern expectations from 2–5 good examples far faster than from long explanations alone.

## 3. How to pick strong few-shot examples
* **Cover real cases and edge cases:** Include typical inputs plus tricky/ambiguous ones the model will actually see in production.
* **Keep examples accurate and consistent:** Every example in your prompt should follow the exact schema and rules you want—bad or inconsistent examples teach bad habits.
* **Watch token overhead:** Every few-shot example is repeated on every call, so keep examples concise and relevant rather than dumping 25 long examples into every request.

## 4. Practical example: Formatting structured release notes
Suppose your CI/CD summary tool formats pull-request titles and descriptions into changelog bullets:
* Providing 3 concise examples showing how PRs map to `Added`, `Fixed`, or `Changed` entries stabilizes output shape across different engineers' PR descriptions.
* If you add a 4th example specifically for a recurring failure (such as breaking API changes), test on your eval set to verify it improves accuracy without bloating prompt tokens unnecessarily.

## 5. Few-shot prompting in RAG & agent applications
* **RAG citation/abstention style:** Show 2–3 examples of answering strictly from context with inline source tags and cleanly saying `"I don't know"` when context lacks the answer.
* **Agent tool-call patterns:** Examples help models pick the right tool and argument structure when multiple similar tools exist, though schemas and deterministic code validation remain essential.

## 6. Practical: Build a few-shot prompt template in Python
```python
def build_few_shot_classifier_prompt(target_text: str) -> str:
    examples = [
        (
            "App crashes immediately when opening notifications.",
            '{"intent": "bug_report", "priority": "p1"}',
        ),
        (
            "Where can I download my GST invoice from last month?",
            '{"intent": "billing_inquiry", "priority": "p3"}',
        ),
        (
            "Please export all my workspace data as CSV.",
            '{"intent": "data_export", "priority": "p2"}',
        ),
    ]

    formatted_examples = "\n".join(
        f"Text: {inp}\nOutput: {out}" for inp, out in examples
    )
    return (
        "Map each support text to a JSON object with keys 'intent' and 'priority'.\n\n"
        f"{formatted_examples}\n\n"
        f"Text: {target_text}\nOutput:"
    )

prompt = build_few_shot_classifier_prompt("Card payment failed with timeout error.")
print(prompt)
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Few-shot prompting updates the model's weights | It only provides in-context examples for that prompt; no model training occurs |
| More examples are always better | Too many or overly long examples increase input cost/latency and can add noise |
| Examples don't need to match your desired output format strictly | Inconsistent examples cause inconsistent outputs; match your target format closely |
| Few-shot examples replace structured output schemas/validation | Examples help alignment, but schema enforcement and code validation keep parsing reliable |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is few-shot prompting, and when is it better than zero-shot prompting?** It supplies a few worked input-output examples in the prompt; it shines when output format, label conventions, or edge-case handling benefit from concrete demonstration.
* **Q2. What is the main cost trade-off of few-shot prompting?** Every example adds input tokens to every request, increasing token cost and prefill latency.
* **Q3. What happens if one of your few-shot examples contains a wrong label or formatting mistake?** The model can imitate that mistake, hurting reliability—so curate and review examples carefully.
* **Q4. How does few-shot prompting differ from fine-tuning?** Few-shot prompting adapts behavior in-context at inference time with examples in the prompt; fine-tuning updates model weights on a training dataset.

## 9. Test your understanding
1. Roughly how many worked examples are typically used in few-shot prompting? *(Usually around 2–5 concise, representative examples.)*
2. Does few-shot prompting permanently change the underlying model weights? *(No.)*
3. Why should you keep few-shot examples concise and on-point? *(They repeat on requests and cost input tokens and context budget.)*
4. If outputs still occasionally break format, what should you pair with prompting? *(Structured outputs / schema validation and evaluation checks.)*

**Key mental model:** Few-shot prompting teaches the pattern *in context* using a few clean examples—show the exact behavior you want and keep examples lean.
