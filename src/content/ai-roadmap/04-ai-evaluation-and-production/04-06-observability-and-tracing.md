---
title: "Observability and Tracing in AI Production — From Basics to Practical Usage"
order: 406
subsection: "Area 04: AI Evaluation and Production"
tags: [ai-roadmap, production, area-04, concept-06]
---

# Observability and Tracing in AI Production — From Basics to Practical Usage

**Observability and tracing** instrument every AI request or multi-step agent run with structured logs, metrics, and **step-by-step execution spans**—capturing inputs/outputs (with sensitive data redacted), prompt/model versions, retrieved chunk IDs/scores, tool calls/arguments/errors, latency per step, and token/cost totals—so engineers can **debug failures, spot regressions, and monitor production reliability**.

Traditional web logs (`HTTP 200 OK in 3.2s`) tell you a request finished, but won't tell you *why* an agent made 6 redundant tool calls, *which* retrieved chunk misled the LLM, or *which* step accounted for `2.8s` of that latency.

## 1. Real-world example: Diagnosing a slow, wrong RAG response in production
Suppose a user reports that an engineering assistant answered a question about `rate_limit_burst` inaccurately and took `7.4 seconds`:
* **Without tracing:** You only see an endpoint request log (`POST /api/chat -> 200`, `7400ms`), leaving you guessing whether retrieval failed, the reranker timed out, or the LLM hallucinated.
* **With structured tracing (Parent Trace $\rightarrow$ Child Spans):**
  1. `span: query_rewrite` (`420ms`, `prompt_v1.2.0`) $\rightarrow$ rewrote query cleanly.
  2. `span: hybrid_retrieval` (`95ms`) $\rightarrow$ returned `15` candidate chunks; true answer chunk `doc_rate_limit#c4` was at rank `12`.
  3. `span: reranker` (`5,800ms`, `status=timeout_fallback`) $\rightarrow$ timed out and fell back to unranked top-`4` chunks, dropping `doc_rate_limit#c4`!
  4. `span: llm_generate` (`1,050ms`, `1,820` input tokens, `140` output tokens) $\rightarrow$ answered from incomplete top-`4` chunks.

In seconds, the trace reveals the exact bottleneck (`reranker` timeout fallback) and why the right chunk got dropped.

## 2. Why AI systems need step-level traces beyond standard APM
* **Non-determinism & multi-step pipelines:** A single user turn can involve query rewriting, vector + BM25 search, reranking, multiple LLM calls, and tool executions—each with its own latency, token count, and failure modes.
* **Feedback loop into Golden Datasets:** Real production failure traces (redacted/cleaned) become high-value new test cases in your golden dataset (`04-03`).

## 3. Core elements of a clean AI trace
1. **Trace & Span Hierarchy:** A root `trace_id` per request/task containing timed child spans (`retrieval`, `rerank`, `llm_call`, `tool_call`, `guardrail`).
2. **Version & Config Metadata:** `prompt_id` + `prompt_version`, `model_name`, `index_version`, `top_k`, and feature flags.
3. **Step Evidence & Telemetry:** Retrieved chunk IDs/scores, tool names + sanitized arguments + status/errors, `input_tokens`, `output_tokens`, estimated cost, and step duration (`latency_ms`).
4. **Privacy & PII/Secret Redaction:** Redact API keys, auth headers, passwords, and sensitive PII *before* writing traces or logs.

## 4. Practical example: Redacting sensitive headers/tokens before logging traces
Suppose an agent tool call inspects request headers or user records:
* Logging raw `Authorization: Bearer ...` or user SSN/card details into trace storage creates a serious security and compliance risk.
* Applying a redaction filter in your tracer ensures traces remain safe to inspect and share across debugging workflows.

## 5. Observability & Tracing in Evals, Cost & Security
* **Connects runtime telemetry to offline evals:** Production traces show real latency (`p95`/`p99`), token spend, tool error rates, and guardrail triggers—guiding what to add to your offline eval suite.
* **Audit trail for agents:** Captures exact tool invocations and human-approval decisions for accountability and incident postmortems.

## 6. Practical: Lightweight structured span tracer with PII/secret redaction in Python
```python
import re
import time
from dataclasses import dataclass, field

SECRET_PATTERNS = [
    re.compile(r"(Bearer\s+)[A-Za-z0-9._-]+", re.IGNORECASE),
    re.compile(r"(AKIA)[A-Z0-9]{16}"),
]

def redact_sensitive(text: str) -> str:
    cleaned = text
    for pat in SECRET_PATTERNS:
        cleaned = pat.sub(r"\1[REDACTED]", cleaned)
    return cleaned

@dataclass
class SpanRecord:
    name: str
    duration_ms: float
    status: str
    attributes: dict = field(default_factory=dict)

class TraceCollector:
    def __init__(self, trace_id: str, prompt_version: str):
        self.trace_id = trace_id
        self.prompt_version = prompt_version
        self.spans: list[SpanRecord] = []

    def record_span(self, name: str, start_time: float, status: str = "ok", **attrs) -> None:
        dur_ms = (time.perf_counter() - start_time) * 1000.0
        safe_attrs = {
            k: redact_sensitive(v) if isinstance(v, str) else v
            for k, v in attrs.items()
        }
        self.spans.append(SpanRecord(name=name, duration_ms=round(dur_ms, 2), status=status, attributes=safe_attrs))

    def summary(self) -> dict:
        return {
            "trace_id": self.trace_id,
            "prompt_version": self.prompt_version,
            "total_spans": len(self.spans),
            "spans": [
                {"name": s.name, "ms": s.duration_ms, "status": s.status, "attrs": s.attributes}
                for s in self.spans
            ],
        }

tracer = TraceCollector(trace_id="tr_9081", prompt_version="rag_answer@v1.1.0")
t0 = time.perf_counter()
time.sleep(0.01)
tracer.record_span("hybrid_retrieval", t0, status="ok", top_k=5, top_doc_id="runbook_retries#c2")

t1 = time.perf_counter()
time.sleep(0.015)
tracer.record_span("llm_generate", t1, status="ok", input_tokens=1420, output_tokens=165, debug_header="Bearer secret_tok_999")

print(tracer.summary())
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Standard HTTP status logs (`200 OK`) are enough to debug AI apps | An AI call can return `200 OK` while retrieving bad chunks, looping on tools, or hallucinating—step-level traces are essential |
| Logging raw prompts and tool payloads without redaction is harmless | Prompts and tool outputs often contain PII, tokens, or private user data—redact sensitive values before storing traces |
| Observability is only needed after an outage happens | Continuous tracing catches latency spikes, token bloat, tool errors, and quality drift early |
| Tracing replaces offline golden evaluations | Tracing shows what happens in live traffic; offline evals test changes safely before rollout—you need both |

## 8. SDE2 / AI engineering interview questions
* **Q1. Why is step-level tracing important in RAG and AI agent systems?** Because each request spans multiple stages (retrieval, reranking, prompt assembly, LLM calls, tool executions); step-level spans isolate which stage caused latency spikes, high token cost, or incorrect outputs.
* **Q2. What key metadata and telemetry should an AI trace capture?** Trace/span IDs and timings, prompt/model/index versions, retrieved chunk IDs/scores, tool names/sanitized arguments/statuses, token counts (`input`/`output`), cost, and guardrail/error events.
* **Q3. What privacy and security precautions apply when logging AI traces?** Redact credentials, API keys, auth headers, and sensitive PII before persistence, enforce access controls on trace viewers, and follow data retention policies.
* **Q4. How do production traces feed back into offline evaluations?** Interesting failure traces or edge cases (sanitized/anonymized) can be curated into your golden dataset so fixes are verified and future regressions are prevented.

## 9. Test your understanding
1. Why is an HTTP `200 OK` status insufficient for debugging an AI/RAG request? *(It doesn't show intermediate retrieval hits, tool errors, step latencies, token counts, or grounding failures.)*
2. Name three fields that should be recorded in an AI request trace. *(Examples: `prompt_version`/`model`, retrieved chunk IDs/scores, tool calls/statuses, step `latency_ms`, and `input`/`output` tokens.)*
3. What must happen before writing user inputs or tool payloads into persistent logs/traces? *(Redact PII, secrets, and sensitive credentials.)*
4. How can production traces improve your golden dataset over time? *(Real failure and edge-case traces can be sanitized and added as regression test cases.)*

**Key mental model:** Observability and tracing turn black-box AI runs into inspectable step-by-step timelines—capturing versions, retrieval/tool steps, latency, tokens, and safe redacted payloads.
