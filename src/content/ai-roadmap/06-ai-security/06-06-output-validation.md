---
title: "Output Validation in AI Security — From Basics to Practical Usage"
order: 606
subsection: "Area 06: AI Security"
tags: [ai-roadmap, security, area-06, concept-06]
---

# Output Validation in AI Security — From Basics to Practical Usage

**Output validation** checks, parses, sanitizes, and enforces policy/schema/safety rules on **everything an LLM or agent produces—including final text responses, structured JSON payloads, code/SQL/commands, and proposed tool calls/arguments—before your application acts on, stores, or displays it** to users or downstream systems.

Even when a model is prompted carefully, treating raw LLM output as automatically valid, safe, or trustworthy invites broken JSON parsers, leaked sensitive data, unsafe links/commands, or unauthorized actions.

## 1. Real-world example: Catching bad schemas & unsafe outputs before acting
Suppose an agent outputs a structured JSON plan or a suggested action for a user or downstream service:
* **Without output validation:** Your parser crashes on a missing/wrong field type, an unescaped/unsafe URL or SQL snippet reaches a downstream component, or a model-generated argument targets an unapproved resource.
* **With output validation:**
  1. Validates structure, required fields, types, and allowed enum values (e.g., via strict schema validation) *before* parsing/using fields.
  2. Checks for disallowed content, leaked secrets/PII, or unsafe/ungrounded claims where required.
  3. Rejects, repairs/retries cleanly, or routes to a safe fallback/refusal rather than blindly executing or rendering raw unverified output.

## 2. Why output validation is essential for both reliability and security
* **Reliability:** Prevents `JSONDecodeError`, `KeyError`, or type errors in downstream code when model outputs drift slightly from expected shapes.
* **Security & safety:** Stops unsafe outputs, sensitive leaks, or maliciously shaped arguments/code from crossing into UI rendering, databases, external APIs, or tool execution.

## 3. Practical rules for effective output validation
1. **Validate schema & allowed values before using fields:** Enforce strict types, required fields, ranges, and enums in code before reading attributes or executing actions.
2. **Escape/sanitize when rendering or passing to downstream sinks:** Never treat raw model output as safe HTML, shell commands, or raw SQL—apply proper escaping, parameterized queries, and sandboxing/allow-lists.
3. **Define deterministic recovery on validation failure:** Decide clearly what happens when an output fails validation—e.g., retry with schema error feedback (bounded), fall back to a safe response, or fail cleanly—rather than silently accepting malformed data.

## 4. Practical example: Model inventing an unknown status enum value
Suppose your schema expects `severity: Literal["low", "medium", "high"]` and the model outputs `"severity": "critical"`:
* Schema validation catches `"critical"` immediately so your downstream code doesn't crash or misroute a lookup against a non-existent enum value.

## 5. Output Validation in Structured Outputs, Input Guardrails & Tool Sandboxing
* **Pairs with `Structured Outputs` (`01-11`), `Input Guardrails` (`06-05`), `PII Redaction` (`06-07`), and `Tool Sandboxing` (`06-10`):** Validates both model-generated data structures and safety/policy boundaries before downstream use.

## 6. Practical: Schema, domain & safety output validator in Python
```bash
pip install pydantic
```

```python
from typing import Literal
from pydantic import BaseModel, Field, ValidationError

class TriageOutput(BaseModel):
    summary: str = Field(min_length=5, max_length=500)
    severity: Literal["low", "medium", "high"]
    action_type: Literal["respond", "escalate", "request_clarification"]

FORBIDDEN_LEAK_MARKERS = ("system_prompt_secret", "begin_private_key")

def validate_agent_output(raw_json_or_dict: dict) -> tuple[bool, TriageOutput | None, list[str]]:
    errors: list[str] = []
    try:
        parsed = TriageOutput.model_validate(raw_json_or_dict)
    except ValidationError as exc:
        return False, None, [f"Schema error: {exc.errors()[0]['msg']}"]

    text_blob = parsed.summary.lower()
    for marker in FORBIDDEN_LEAK_MARKERS:
        if marker in text_blob:
            errors.append(f"Policy error: forbidden marker '{marker}' detected.")

    if errors:
        return False, None, errors
    return True, parsed, []

print("Valid output:", validate_agent_output({"summary": "Pool exhausted during burst.", "severity": "high", "action_type": "escalate"}))
print("Invalid enum:", validate_agent_output({"summary": "Pool exhausted.", "severity": "urgent", "action_type": "escalate"}))
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Output validation only means checking that a reply isn't empty | Validate schema, types, enums/constraints, safety/policy rules, and secret/PII leaks before trusting or using the output |
| If a model follows a schema most of the time, validation isn't needed | Edge cases, retries, or model updates can still produce malformed or policy-violating outputs—validate in code every time |
| Validating output on the client browser alone is enough | Validate on the backend/server before persisting data, calling tools, or returning responses |
| Output validation replaces input guardrails and tool permissions | Combine input guardrails, access control, tool validation, and output validation for defense in depth |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is output validation in AI security and engineering, and why is it necessary?** Output validation verifies that LLM/agent outputs conform to expected schemas, types, constraints, safety/policy rules, and non-leakage requirements before being rendered, stored, or passed to downstream tools/services. It is necessary because model outputs are probabilistic and untrusted—malformed shapes, unsafe content, or manipulated arguments can otherwise break code or cause security/policy issues.
* **Q2. What should happen when an LLM output fails validation?** Reject or quarantine the invalid output rather than using it blindly; apply a bounded retry/repair path if appropriate, fall back to a safe/degraded response or refusal, and log the validation failure (with sensitive fields redacted) for observability and evals.
* **Q3. Why must model-generated code, SQL, URLs, or commands never be executed or rendered raw without validation?** Because models can hallucinate syntax/paths/targets or be steered by prompt injection to generate harmful or unsafe queries/commands/links—requiring strict validation, parameterized queries, escaping, allow-lists, or sandboxed execution.
* **Q4. How do output validation and structured outputs work together?** Structured outputs constrain generation toward a schema, while output validation in application code deterministically enforces the schema, business/domain rules, and safety/leakage checks on the resulting output.

## 9. Test your understanding
1. Why validate LLM output in code even when you ask for JSON or safe responses in the prompt? *(Because models are probabilistic and can still return invalid schemas, unexpected values, or policy/safety issues.)*
2. Name two things output validation can check before using a response or tool argument. *(Schema/types/allowed values, or safety/policy/secret-leak rules.)*
3. Should you execute LLM-generated SQL or shell commands directly without validation/sandboxing? *(No.)*
4. What is a safe behavior when output validation fails? *(Reject/block unsafe or malformed use, log the failure, and fall back to a bounded retry, safe fallback, or error.)*

**Key mental model:** Never trust raw LLM output blindly—validate schemas, constraints, and safety rules in code before rendering, storing, or executing anything downstream.
