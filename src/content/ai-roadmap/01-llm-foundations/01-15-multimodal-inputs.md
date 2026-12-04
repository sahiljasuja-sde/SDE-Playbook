---
title: "Multimodal Inputs in LLMs — From Basics to Practical Usage"
order: 115
subsection: "Area 01: LLM Foundations"
tags: [ai-roadmap, llm, area-01, concept-15]
---

# Multimodal Inputs in LLMs — From Basics to Practical Usage

**Multimodal inputs** let an LLM take **images, PDFs/documents, or audio** alongside text in a single request—allowing the model to inspect visual layouts, charts, screenshots, scanned pages, or spoken input instead of forcing everything into plain text first.

Many real-world inputs—such as UI screenshots, receipts, diagrams, or voice notes—lose important structure or meaning if stripped down to plain text alone.

## 1. Real-world example: Triaging a checkout bug screenshot
Suppose a user uploads a mobile screenshot showing a payment error modal plus a short text note:
`Getting this error right after tapping Pay Now.`

A text-only prompt couldn't see error codes, layout overlap, or UI state shown inside the image. With multimodal input, the model can inspect both the image (e.g., error banner text and button state) and the user's text note together to help diagnose the issue.

## 2. Why multimodal inputs matter beyond plain text
* **Visual & spatial layout:** Tables, forms, charts, diagrams, and UI screens carry structure that raw OCR or text dumps can scramble.
* **Non-text modalities:** Audio clips and multi-page visual PDFs often contain critical cues that text alone misses.
* **Trade-offs to keep in mind:** Images/PDFs/audio typically add more tokens and latency than short text, and visual OCR/reading of tiny text or dense tables can still make mistakes—so test on real examples and validate critical fields.

## 3. How multimodal inputs work in practice
1. **Input encoding / attachment:** Send text alongside image URLs/base64 data, document/PDF inputs, or audio inputs according to the provider's multimodal message format.
2. **Cross-modal processing:** The model processes visual/audio/text tokens together so text instructions can refer to elements inside the image, PDF, or audio clip.
3. **Structured or grounded output:** Pair multimodal inputs with clear instructions and schemas (e.g., extracting line items or listing visible issues) and verify against ground truth.

## 4. Practical example: Processing a multi-page PDF report
Suppose a user uploads a 40-page financial or technical PDF:
* Sending all 40 pages at high resolution/detail on every request can be slow and token-heavy.
* Depending on your pipeline, you may extract/index relevant sections first or send targeted pages/images needed for the task—measuring accuracy, latency, and token cost on real documents.

## 5. Multimodal inputs in RAG & agent applications
* **Document parsing / RAG:** PDFs often mix headings, tables, and diagrams; parsing structure cleanly and handling visual/tabular pages thoughtfully improves retrieval and answers.
* **Agent workflows:** An agent inspecting a UI screenshot or error chart can decide which diagnostic tool or log query to run next—still subject to tool permissions, step budgets, and human approval for risky actions.

## 6. Practical: Build a multimodal message payload structure in Python
```python
def build_image_plus_text_message(prompt_text: str, image_url: str) -> list[dict]:
    return [
        {
            "role": "user",
            "content": [
                {"type": "text", "text": prompt_text},
                {"type": "image_url", "image_url": {"url": image_url}},
            ],
        }
    ]

payload = build_image_plus_text_message(
    prompt_text="Summarize the main metric trend shown in this chart in 2 bullet points.",
    image_url="[https://example.com/charts/q4-latency.png](https://example.com/charts/q4-latency.png)",
)
print("Content blocks:", len(payload[0]["content"]))
print("Blocks:", payload[0]["content"])
```
*(Exact multimodal content block schemas and supported file/audio/image types vary by model and SDK.)*

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Multimodal models never misread text or numbers inside an image | Visual/document models can still misread small text, dense tables, or blurry scans; verify critical outputs |
| Images cost zero tokens because they aren't words | Visual/document/audio inputs consume tokens/compute and affect latency and cost |
| Sending a 100-page PDF at maximum detail is always best | Large multimodal inputs increase cost and latency; targeted selection/retrieval often works better |
| Multimodal input replaces all document parsing or structured extraction | Good document parsing, chunking, and schema validation still matter in production systems |

## 8. SDE2 / AI engineering interview questions
* **Q1. What are multimodal inputs in LLM applications?** Providing non-text media—such as images, PDFs, or audio—alongside text so the model can reason across multiple modalities.
* **Q2. When is a multimodal input helpful compared to text-only input?** When visual layout, charts, screenshots, diagrams, scanned documents, or audio contain information that plain text lacks or distorts.
* **Q3. What cost, latency, and accuracy trade-offs come with multimodal inputs?** Media inputs add token/compute overhead and latency, and visual/audio perception can still make errors on fine details—requiring evals and validation.
* **Q4. How do multimodal inputs connect to RAG and document pipelines?** Documents like PDFs often contain tables, figures, and multi-column layouts that need proper parsing/chunking and grounded answers with citations.

## 9. Test your understanding
1. Can a multimodal prompt combine text with an image, PDF, or audio? *(Yes, when supported by the model/API.)*
2. Do images or PDFs have zero impact on token budget or latency? *(No—they add token/compute work and latency.)*
3. Should you still validate extracted numbers or facts from an image/PDF? *(Yes—visual/document reading can make mistakes.)*
4. How should you choose between sending full documents vs. targeted pages/chunks? *(Test quality, latency, and cost on real examples in an eval set.)*

**Key mental model:** Multimodal inputs let models read beyond plain text—use them when visual/document/audio context adds real signal, and measure cost, latency, and accuracy carefully.
Reply next to get the final 5 detailed Markdown guides for Area 01 (LLM — Concepts 01-16 Fine-tuning with LoRA through 01-20 Open vs Closed Models), or tell me which concept or area you want next.
