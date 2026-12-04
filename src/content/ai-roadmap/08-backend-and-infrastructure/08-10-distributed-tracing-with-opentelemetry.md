---
title: "Distributed Tracing with OpenTelemetry in Backend & Infrastructure — From Basics to Practical Usage"
order: 810
subsection: "Area 08: Backend and Infrastructure"
tags: [ai-roadmap, backend, area-08, concept-10]
---

# Distributed Tracing with OpenTelemetry in Backend & Infrastructure — From Basics to Practical Usage

**Distributed tracing with OpenTelemetry (OTel)** instruments **end-to-end requests, async jobs, and multi-step workflows across services, stages, databases/vector stores, tools, and LLM/embedding calls** using **standardized spans, parent-child relationships, attributes/tags, events, and a unified `trace_id`**—so you can **see where time (`latency` / `TTFT`) is spent, spot bottlenecks or failures across boundaries, and correlate metrics and logs** in a vendor-neutral way.

In AI applications—where a single user request or agent task may cross an API gateway, auth/guardrails, retrieval/reranking, one or more LLM calls, tool executions, and caching—a single total latency number doesn't tell you *which step* took `2.4 seconds` or failed; distributed tracing makes every stage visible.

## 1. Real-world example: Pinpointing a slow stage in a RAG + Agent request
Suppose a user asks a question and total response time is `2,800ms`:
* **Without distributed tracing:** You only see `2,800ms` total latency on the HTTP endpoint—guessing whether retrieval, reranking, an LLM call, or a tool call caused the delay.
* **With OpenTelemetry distributed tracing:**
  * A single `trace_id` links child spans across the request:
    * `input_guardrail` (`12ms`)
    * `hybrid_retrieval + rerank` (`680ms`)
    * `llm_call_1 (tool_plan)` (`520ms`)
    * `tool_lookup_orders` (`1,180ms` $\leftarrow$ **bottleneck!**)
    * `llm_call_2 (final_answer)` (`328ms`)
  * You immediately see `tool_lookup_orders` took `1,180ms` (and can attach non-sensitive attributes like `model`, `stage`, `status`, `token_count`, `error_type`).

## 2. Why OpenTelemetry matters for backend & AI observability
* **Vendor-neutral standard:** OpenTelemetry provides standard APIs/SDKs, context propagation, and span concepts so you aren't locked into a single observability vendor's proprietary instrumentation format.
* **Connects services, async jobs & logs:** Propagating trace context across HTTP calls, queues/workers, and logs lets you follow a workflow across process and service boundaries using `trace_id` / `span_id`.

## 3. Practical rules for OpenTelemetry tracing in AI systems
1. **Redact PII & secrets before recording span attributes/events:** Never attach raw API keys, credentials, or unredacted sensitive PII into trace attributes or logs (`06-07`, `06-11`).
2. **Propagate trace context across async boundaries & workers:** Pass trace/correlation context when enqueuing background jobs or calling downstream services so async work stays connected to its parent trace where appropriate.
3. **Avoid high-cardinality span explosion & keep overhead bounded:** Use clean, bounded attributes (like `stage`, `model`, `status`, `error_type`) rather than unbounded per-request random labels, and sample/export asynchronously so tracing doesn't hurt latency or cost.

## 4. Practical example: Correlating a user error report with a `trace_id`
Suppose a user reports a failed or slow request:
* Returning or logging a `trace_id` lets on-call engineers pull up the exact span tree for that request—seeing exact stage durations, status codes, and where an error or timeout occurred.

## 5. Distributed Tracing with OpenTelemetry in Observability, Cost Alerts & Incident Response
* **Pairs with `Observability and Tracing` (`04-06`), `Cost Monitoring & Alerts` (`07-14`), and `Incident Response` (`07-10`):** Provides the structured span/trace foundation behind latency breakdown, debugging, and incident triage.

## 6. Practical: Lightweight OpenTelemetry-style span & trace builder in Python
```python
from contextlib import contextmanager
from dataclasses import dataclass, field
import time
import uuid

@dataclass
class SpanRecord:
    trace_id: str
    span_id: str
    parent_span_id: str | None
    name: str
    duration_ms: float = 0.0
    status: str = "OK"
    attributes: dict = field(default_factory=dict)

class TraceCollector:
    def __init__(self):
        self.spans: list[SpanRecord] = []

    @contextmanager
    def start_span(
        self,
        name: str,
        trace_id: str | None = None,
        parent_span_id: str | None = None,
        attributes: dict | None = None,
    ):
        tid = trace_id or uuid.uuid4().hex
        sid = uuid.uuid4().hex[:16]
        rec = SpanRecord(
            trace_id=tid,
            span_id=sid,
            parent_span_id=parent_span_id,
            name=name,
            attributes=dict(attributes or {}),
        )
        t0 = time.perf_counter()
        try:
            yield rec
        except Exception as exc:
            rec.status = "ERROR"
            rec.attributes["error_type"] = type(exc).__name__
            raise
        finally:
            rec.duration_ms = round((time.perf_counter() - t0) * 1000.0, 2)
            self.spans.append(rec)

collector = TraceCollector()
with collector.start_span("request.handle", attributes={"route": "/v1/rag/query"}) as root:
    with collector.start_span("rag.retrieve", trace_id=root.trace_id, parent_span_id=root.span_id, attributes={"top_k": 5}):
        time.sleep(0.01)
    with collector.start_span("llm.generate", trace_id=root.trace_id, parent_span_id=root.span_id, attributes={"model": "qwen2.5-7b"}):
        time.sleep(0.015)

for s in collector.spans:
    print(f"[{s.trace_id[:8]}] {s.name} (parent={s.parent_span_id[:6] if s.parent_span_id else None}) -> {s.duration_ms}ms [{s.status}] {s.attributes}")
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Distributed tracing is only useful for microservices with 20 separate containers | Even a single modular AI service with retrieval, reranking, LLM calls, tools, and async workers benefits hugely from per-stage spans to spot bottlenecks and failures |
| OpenTelemetry locks you into one specific observability vendor | OpenTelemetry is an open, vendor-neutral standard for instrumentation, context propagation, and telemetry data |
| Putting raw prompts, user PII, or secrets into span attributes is harmless | Scrub/redact PII and secrets before recording span attributes/events—traces can be viewed by many tools/people |
| Total request latency alone tells you where to optimize | Per-stage spans show exact breakdown across retrieval, model calls, tools, and I/O so you optimize the real bottleneck |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is distributed tracing with OpenTelemetry, and why is it valuable in AI applications?** OpenTelemetry provides standardized instrumentation and context propagation to capture hierarchical spans, timings, statuses, and attributes across steps, services, and workers under a shared `trace_id`. In AI systems—which combine retrieval, reranking, model calls, tools, and sometimes queues/sub-steps—tracing reveals *which specific stage* drives latency, errors, or token/cost anomalies rather than hiding behind a single aggregate request duration.
* **Q2. How do parent-child spans and `trace_id` propagation help debug multi-step or async AI workflows?** They link related operations across stages, downstream services, or queued background jobs so you can reconstruct the full execution path, inspect stage-by-stage timing and failures, and correlate logs/metrics for a specific request or job.
* **Q3. What security and privacy practices apply to OpenTelemetry spans in AI systems?** Redact or omit PII, secrets/API keys, and sensitive raw payloads before attaching span attributes or events, restrict access to trace data appropriately, and keep attributes structured and bounded.
* **Q4. How do distributed tracing, metrics, and logs complement each other in observability?** Metrics provide fast, aggregated numerical signals/alerts (`p95` latency/TTFT, error/`429` rates, token spend, queue depth); distributed traces show step-by-step execution flow and stage timings for specific requests; and structured logs (correlated with `trace_id`) provide detailed event context when investigating issues.

## 9. Test your understanding
1. Why is per-stage tracing helpful even in a modular AI backend with retrieval, LLM calls, and tools? *(Because it shows which specific stage took time or failed instead of only showing total request latency.)*
2. What does OpenTelemetry provide as a standard across services and tools? *(Vendor-neutral instrumentation, span/trace context propagation, and standardized telemetry conventions.)*
3. Why must you redact PII and secrets before adding attributes or events to spans? *(To prevent sensitive personal data or credentials from leaking into trace stores and logs.)*
4. How do `trace_id`s connect traces, metrics, and logs? *(They let you correlate a specific request/workflow across spans, logs, and error/latency observations during debugging.)*

**Key mental model:** Instrument AI workflows with OpenTelemetry spans and `trace_id` propagation—exposing stage-level latency and failures while keeping PII and secrets out of traces.
You have now completed all 10 extra-detailed guides for Area 08 (Backend & Infrastructure — 08-01 through 08-10), finishing the entire roadmap (01-01 through 08-10)! Would you like to revisit any specific area or topic for deeper practice, system design walkthroughs, or interview prep?
