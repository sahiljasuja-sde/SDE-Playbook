---
title: "Structured Outputs in LLMs — From Basics to Practical Usage"
order: 111
subsection: "Area 01: LLM Foundations"
tags: [ai-roadmap, llm, area-01, concept-11]
---

# Structured Outputs in LLMs — From Basics to Practical Usage

**Structured outputs** constrain or guide an LLM's response to conform to a predictable schema—such as strict JSON with typed fields, enums, and required keys—so downstream code can parse and validate the output reliably without brittle regex or string splitting.

Instead of hoping the model writes clean JSON and doesn't wrap it in extra prose, structured outputs make machine-readable responses reliable for application pipelines.

## 1. Real-world example: Extracting fields from a support ticket
Suppose an incoming support message says:
`Hi, order ORD-88412 arrived with a cracked screen. Please replace it. My email is dev@example.com.`

If you ask for free-form text, one run might return markdown bullets and another might return prose. With a structured output schema:
```json
{
  "order_id": "ORD-88412",
  "issue_type": "damaged_item",
  "requested_action": "replacement",
  "needs_human_review": false
}
```
Your backend can deserialize this directly into a typed object/dataclass and route it to an automated replacement workflow.

## 2. Why structured outputs matter in production
* **Eliminates fragile text parsing:** Parsing free-form LLM text with regex or `json.loads()` on raw prose frequently breaks when the model adds `"Sure! Here is the JSON:"` or omits a trailing quote.
* **Connects LLMs cleanly to application logic:** Databases, UI components, routers, and downstream APIs need typed fields, enums, and booleans—not paragraphs.

## 3. How structured outputs work in practice
* **Schema definition:** Define allowed fields, types (`string`, `integer`, `number`, `boolean`, `array`, `object`), enums, and required keys (for example via JSON Schema or Pydantic models).
* **Schema adherence vs. semantic correctness:** Schema enforcement helps ensure the **shape/types** match your contract, but a syntactically valid JSON field can still hold a wrong or hallucinated value if the prompt lacks grounding or clear rules.

## 4. Practical example: Routing intents in an AI gateway
Suppose a request router classifies incoming queries into `{"route": "faq" | "rag_docs" | "agent_workflow", "confidence": 0.92}`:
* Because `route` is restricted to a known enum, your router never hits an unknown branch name or crashes on a missing key.
* Pairing a schema with a fallback/default path handles edge cases gracefully when confidence is low or inputs are ambiguous.

## 5. Structured outputs in RAG & agent applications
* **RAG structured answers & citations:** Return `{"answer": "...", "citations": [{"source_id": "doc_3", "quote": "..."}], "confidence": "high" | "low"}` so the UI renders source chips cleanly and checks whether evidence exists.
* **Agent tool & plan schemas:** Tool calls and step plans rely on structured arguments so executors can validate parameters before running actions.

## 6. Practical: Define & validate a schema with Pydantic in Python
```bash
pip install pydantic
```

```python
from typing import Literal
from pydantic import BaseModel, Field

class TicketClassification(BaseModel):
    category: Literal["billing", "technical_bug", "shipping", "account"]
    priority: Literal["low", "medium", "high"]
    summary: str = Field(max_length=160)

# Example payload returned by an LLM call
raw_model_json = '{"category": "shipping", "priority": "high", "summary": "Order arrived damaged; replacement requested."}'
parsed = TicketClassification.model_validate_json(raw_model_json)

print("Parsed model:", parsed)
print("Category:", parsed.category, "| Priority:", parsed.priority)
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Structured output guarantees factual accuracy inside every field | It enforces output format/schema structure, not factual truth or grounding |
| `json.loads()` on a prompt asking "please reply in JSON" is always enough | Models can still include wrapper text or format errors unless constrained/validated properly |
| Deeply nested, giant schemas never hurt model quality | Overly complex schemas with ambiguous fields can confuse generation or add token overhead |
| Validation in application code is unnecessary when using schemas | Always validate types/bounds/enums in your code (e.g., Pydantic) before acting on fields |

## 8. SDE2 / AI engineering interview questions
* **Q1. Why do production LLM apps use structured outputs instead of parsing free-form text?** They give deterministic keys, types, and enums that integrate cleanly with application code, APIs, and databases without fragile string parsing.
* **Q2. What is the difference between valid JSON/schema conformance and semantic accuracy?** Schema conformance means the output matches the required structure and types; semantic accuracy means the values themselves are true and supported by context/evidence.
* **Q3. How do you handle a case where a required field cannot be determined from the input?** Include an explicit nullable/optional field or an `"unknown"` / `"insufficient_info"` enum value rather than forcing the model to guess.
* **Q4. Why pair structured outputs with a `I don't know` / low-confidence indicator in RAG?** So the system can abstain or ask for clarification when retrieved sources don't support an answer.

## 9. Test your understanding
1. What problem do structured outputs solve compared to free-form text replies? *(Reliable schema/type conformance for downstream code parsing.)*
2. Does matching a JSON schema guarantee a field's value is factually true? *(No—schema structure and factual accuracy are separate.)*
3. What should you do if an input doesn't contain enough info for a field? *(Allow null/optional or an explicit unknown value instead of forcing fabrication.)*
4. Should you still validate parsed outputs in your application layer? *(Yes.)*

**Key mental model:** Structured outputs give your code a reliable typed contract for LLM responses—validate the payload in your app and still ground the values inside it.
