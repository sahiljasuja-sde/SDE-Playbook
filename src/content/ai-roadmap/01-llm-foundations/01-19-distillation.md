---
title: "Distillation in LLMs — From Basics to Practical Usage"
order: 119
subsection: "Area 01: LLM Foundations"
tags: [ai-roadmap, llm, area-01, concept-19]
---

# Distillation in LLMs — From Basics to Practical Usage

**Knowledge distillation** is a process where a smaller, faster, cheaper **"student" model** is trained to match or approximate the behavior, outputs, or reasoning patterns of a larger, more capable **"teacher" model** on target tasks.

Instead of paying large-model latency and cost on every request forever, distillation transfers useful task capability into a compact model that is cheaper to run at scale.

## 1. Real-world example: Replacing a large model on high-volume classification/routing
Suppose your product handles `500,000` queries/day for intent classification and structured extraction:
* A large frontier/heavy model gives high accuracy, but every call is slower and costlier at `500,000` calls/day.
* You generate clean, verified training examples/outputs using the strong teacher model (filtered and checked for quality) and train a smaller student model on that specific task.
* Once validated on your eval set, the smaller student model serves high-volume routine traffic faster and cheaper, while complex/edge cases can still escalate to a stronger model.

## 2. Why distillation matters in AI engineering
* **Lower inference cost and latency at scale:** Smaller models generally require less compute/memory per token, making high-QPS production workloads much more economical.
* **Focused task competence:** A compact model doesn't need to be the best at every obscure topic in the world if it excels at your specific domain task and output format.
* **Works well with model routing:** A distilled/small model can handle the common case fast while routing hard cases to a larger model.

## 3. How distillation works in practice
1. **Define a narrow, clear target task:** Distillation works best on well-scoped tasks (classification, extraction, summarization, specific coding/formatting patterns) rather than vague "be smart at everything."
2. **Build a high-quality teacher dataset:** Collect representative inputs, generate teacher outputs (and/or rationales/structured labels), and **filter/audit** them so bad teacher mistakes don't get copied.
3. **Train the student model & evaluate:** Fine-tune the student model and measure accuracy, latency, and cost per request against both the baseline student and the teacher on a held-out test set.

## 4. Practical example: Auditing teacher data before training a student
Suppose a teacher model hallucinates citations or produces invalid JSON on `8%` of tricky prompts:
* If you blindly train a student on raw teacher outputs without filtering, the student will learn those exact flaws too.
* Validating schemas, checking ground truth, and curating clean examples improves student reliability and avoids baking teacher errors into the smaller model.

## 5. Distillation in RAG & AI system design
* **Cost optimization & latency tiers:** Distilled/smaller models help bring down cost per request and improve latency on high-volume stages while keeping larger models for harder reasoning or complex synthesis.
* **Always check provider terms & quality:** Ensure your data generation/training pipeline respects model terms of service and benchmark student quality on real edge cases.

## 6. Practical: Filter & validate teacher-generated training pairs in Python
```python
from pydantic import BaseModel, ValidationError

class SummaryLabel(BaseModel):
    topic: str
    concise_summary: str

def build_clean_distillation_dataset(raw_records: list[dict]) -> list[dict]:
    clean_rows = []
    for rec in raw_records:
        prompt = rec.get("prompt", "").strip()
        raw_target = rec.get("teacher_json", "")
        if not prompt or not raw_target:
            continue
        try:
            parsed = SummaryLabel.model_validate_json(raw_target)
        except ValidationError:
            # Drop malformed teacher outputs so they aren't learned by the student
            continue
        if len(parsed.concise_summary.split()) <= 40:
            clean_rows.append({
                "input": prompt,
                "output": parsed.model_dump_json(),
            })
    return clean_rows

samples = [
    {
        "prompt": "Summarize caching in Redis.",
        "teacher_json": '{"topic": "caching", "concise_summary": "Redis stores hot key-value data in memory for fast reads."}',
    },
    {
        "prompt": "Bad output row",
        "teacher_json": '{"topic": "caching"',  # Invalid JSON -> filtered out
    },
]

cleaned = build_clean_distillation_dataset(samples)
print("Kept examples:", len(cleaned))
print("Sample row:", cleaned[0])
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| A distilled small model will automatically match the teacher on every open-ended task | Students typically specialize best on targeted tasks/distributions; hard or out-of-distribution tasks can still favor larger models |
| Any teacher output is automatically ground truth | Teachers can still hallucinate or make mistakes; filter and validate training data |
| Distillation eliminates the need for evals | You must evaluate the student model on a held-out test set before replacing the teacher |
| Distillation is the same as quantization | Distillation trains a smaller model to mimic a larger one; quantization lowers numerical bit-width of weights/activations |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is knowledge distillation in LLMs and why do teams use it?** It transfers capabilities from a larger "teacher" model into a smaller "student" model so high-volume production tasks can run with lower latency and lower serving cost.
* **Q2. What is the main risk of training a student on unfiltered teacher outputs?** If the teacher produces hallucinations, formatting errors, or biases, the student can learn and repeat those errors.
* **Q3. How does distillation pair with model routing in production?** A fast, inexpensive distilled/small model can handle routine/easy requests while routing complex or low-confidence requests to a stronger model.
* **Q4. How do you evaluate whether a distilled model is ready for production?** Compare accuracy/task metrics, p95 latency, and cost per request against your baseline and teacher on a held-out eval set.

## 9. Test your understanding
1. In distillation, which model is typically larger and which is trained to be faster/cheaper to run? *(The teacher is larger/stronger; the student is smaller/more efficient to serve.)*
2. Should you filter/validate teacher outputs before training a student model? *(Yes—to avoid copying teacher errors and bad formats.)*
3. Does distillation change numerical bit-width or train a smaller model? *(It trains a smaller student model; quantization reduces bit-width.)*
4. When is distillation most valuable? *(On high-volume, well-scoped tasks where lower cost and latency per request matter.)*

**Key mental model:** Distillation transfers focused capability from a heavy teacher to a lighter student to cut latency and cost on high-volume tasks—validate data and evals carefully.
