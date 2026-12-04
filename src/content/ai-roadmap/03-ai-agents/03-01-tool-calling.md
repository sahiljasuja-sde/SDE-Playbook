---
title: "Tool Calling in AI Agents — From Basics to Practical Usage"
order: 301
subsection: "Area 03: AI Agents"
tags: [ai-roadmap, agents, area-03, concept-01]
---

# Tool Calling in AI Agents — From Basics to Practical Usage

**Tool calling** (also called function calling) is how an LLM requests an external action or data lookup by returning a structured **tool/function name and arguments**—which your application executes in code and sends back as a tool result—rather than forcing the model to guess live state, execute side effects directly, or rely purely on pretraining memory.

The model decides *which* tool to invoke and *with what arguments*; **your application** remains the execution boundary that validates inputs, runs the code/API, enforces permissions, and feeds the result back into the conversation.

## 1. Real-world example: Checking order status & triggering a refund lookup
Suppose a user asks a customer-support agent:
`Can you check the status of order ORD-90412 and tell me if it's eligible for a return?`

An LLM alone doesn't have live access to your order database. With tool calling:
1. **Model proposes a tool call:** Instead of guessing or writing a fake status, the model returns a structured call:
   `tool_name = "get_order_status"`, `arguments = {"order_id": "ORD-90412"}`.
2. **Application executes safely:** Your backend validates `order_id` format and caller permissions, queries the database/service, and gets `{"status": "DELIVERED", "delivered_at": "2026-11-22", "return_window_days": 14}`.
3. **Result sent back to model:** Your code appends a tool-result message containing that JSON payload.
4. **Model synthesizes response:** The model reads the factual tool output and replies clearly to the user with grounded details.

## 2. Why tool calling is essential beyond text generation
* **Access to live, private, or dynamic data:** Order databases, ticketing systems, calendars, metrics/logs, search indexes, and internal APIs.
* **Deterministic computation & actions:** Running calculators, SQL/API queries, code tests, or ticketing actions instead of hoping the LLM guesses numbers or state.
* **Clear separation of proposal vs. execution:** The LLM *requests* an action; your deterministic code *executes* it—allowing schema validation, auth checks, rate limits, and human approvals before anything risky happens.

## 3. How a single tool-calling round-trip works
1. **Define tool schemas:** Give the model clear tool names, descriptions of *when* to use each tool, and typed parameter schemas (required fields, types, enums, descriptions).
2. **Send prompt + tool declarations:** The model may respond with normal text (no tool needed) or one or more structured tool calls.
3. **Validate & execute in code:** Check tool name exists in an allow-list, validate arguments (e.g., via Pydantic), check user authorization, and execute with timeout/error handling.
4. **Return tool output (including errors clearly):** Even if a tool fails (e.g., `404 Not Found` or validation error), returning a structured error message lets the model recover or explain cleanly rather than hanging.

## 4. Practical example: Tool descriptions & schema ambiguity
Suppose you define two similar tools:
* `search_docs(query: str)`
* `search_tickets(query: str, status: str)`

If descriptions are vague (`"Searches stuff"`), the model may pick the wrong tool or omit required filters. Clear descriptions stating *exact scope, inputs, and when to use each tool*—paired with strict parameter validation—dramatically improve reliability.

## 5. Tool calling in Agents, RAG & Security
* **Least-privilege & validation:** Never pass raw, unvalidated model arguments straight into shell commands, SQL strings, or privileged APIs—validate schemas, enforce permissions, and sandbox/approve risky actions.
* **Observability:** Log every tool call name, sanitized arguments, execution status, and latency so you can debug failures and run `Tool Call Accuracy` evals.

## 6. Practical: Schema validation & safe tool dispatcher in Python
```bash
pip install pydantic
```

```python
from typing import Literal
from pydantic import BaseModel, Field, ValidationError

class GetOrderArgs(BaseModel):
    order_id: str = Field(min_length=3, max_length=32, pattern=r"^[A-Za-z0-9_-]+$")

class CreateTicketArgs(BaseModel):
    subject: str = Field(min_length=3, max_length=120)
    severity: Literal["low", "medium", "high"]

def get_order_status(args: GetOrderArgs) -> dict:
    # Simulated database lookup
    return {"order_id": args.order_id, "status": "SHIPPED", "eta": "2026-12-06"}

def create_support_ticket(args: CreateTicketArgs) -> dict:
    return {"ticket_id": "TCK-501", "status": "OPEN", "severity": args.severity}

TOOL_REGISTRY = {
    "get_order_status": (GetOrderArgs, get_order_status),
    "create_support_ticket": (CreateTicketArgs, create_support_ticket),
}

def dispatch_tool_call(tool_name: str, raw_args: dict) -> dict:
    if tool_name not in TOOL_REGISTRY:
        return {"ok": False, "error": f"Unknown or disallowed tool: {tool_name}"}
    schema_cls, fn = TOOL_REGISTRY[tool_name]
    try:
        validated = schema_cls.model_validate(raw_args)
    except ValidationError as exc:
        return {"ok": False, "error": f"Invalid arguments: {exc.errors()}"}
    try:
        data = fn(validated)
        return {"ok": True, "data": data}
    except Exception as exc:
        return {"ok": False, "error": f"Tool execution failed: {type(exc).__name__}"}

print(dispatch_tool_call("get_order_status", {"order_id": "ORD-90412"}))
print(dispatch_tool_call("create_support_ticket", {"subject": "API latency", "severity": "urgent"}))
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| The LLM itself executes your Python function or API call directly | The LLM outputs a structured tool-call request (name + arguments); your application code executes the function and returns the result |
| Tool calling guarantees the model will always pick the right tool or valid args | Models can still pick suboptimal tools or malformed arguments—enforce schemas, validation, error handling, and evals |
| Giving a model 40 overlapping tools has no downside | Too many or ambiguous tools can confuse tool selection and bloat prompt tokens; keep tool sets focused and well-scoped |
| Model-proposed arguments are automatically safe to trust | Always validate arguments, enforce permissions/authorization, and guard/approve high-impact side effects in code |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is tool calling in LLM applications, and how does execution work?** The model emits a structured tool name and argument payload instead of guessing or only replying in text; the host application validates and runs the underlying tool/function and sends the result back to the model to continue reasoning or answer.
* **Q2. Why should your application validate tool arguments even when using structured tool schemas?** Defense in depth: validation catches type/range/format errors, prevents injection/bad inputs, and ensures safe error messages are returned to the model without crashing the service.
* **Q3. How do you design clear tools so an agent selects them accurately?** Give each tool a distinct purpose, clear description of when to use/not use it, concise parameter descriptions, strict types/enums, and clean error responses.
* **Q4. How do you evaluate tool calling in production?** Track `Tool Call Accuracy` (right tool + valid/accurate arguments), tool error rates, retry/fallback behavior, latency, and token cost across test cases.

## 9. Test your understanding
1. Does the LLM execute the external API/function itself, or does your application execute it? *(Your application executes it after receiving the model's structured tool-call request.)*
2. What should your code return if a tool call fails or has invalid arguments? *(A structured error result so the model can recover or report the failure cleanly without crashing.)*
3. Why keep tool descriptions and schemas clear and non-overlapping? *(To reduce tool-selection confusion and wasted tokens.)*
4. Should you enforce permissions/authorization in code rather than trusting prompt text? *(Yes—always enforce auth and least privilege in code.)*

**Key mental model:** Tool calling is a structured contract where the model *proposes* a tool + arguments and your code *validates, authorizes, and executes* them safely.
