---
title: "REST vs. gRPC vs. GraphQL vs. WebSockets"
order: 3
---

# REST vs. gRPC vs. GraphQL vs. WebSockets

Choose API protocol by interaction shape and client ecosystem. REST models resource operations; gRPC provides typed RPC and streaming; GraphQL lets clients shape aggregate reads; WebSockets maintain a full-duplex session. Protocol does not itself solve auth, delivery, or consistency.

## Architecture

```mermaid
flowchart LR
  C[Client] --> R[REST resource API]
  C --> G[gRPC service]
  C --> Q[GraphQL endpoint]
  C <-->|duplex session| W[WebSocket gateway]
  R --> S[Services]
  G --> S
  Q --> S
  W --> E[Events or push]
```

## Example capacity estimate

Assume 10,000 API requests/s at 4 KiB combined payload: about 39 MiB/s application payload. For 100,000 concurrent WebSockets with 1 KiB heartbeat every 30 s, heartbeat traffic alone is ~3,333 messages/s each way; keep connection memory and fanout budgets separate.

## Design details

Choose API protocol by interaction shape and client ecosystem. REST models resource operations; gRPC provides typed RPC and streaming; GraphQL lets clients shape aggregate reads; WebSockets maintain a full-duplex session. Protocol does not itself solve auth, delivery, or consistency. The system should make ownership explicit: which component is authoritative, which data is derived, and which work can be retried. Separate the synchronous user-visible path from asynchronous enrichment or repair. Define a measurable service objective for latency, correctness, and recovery rather than sizing only for average throughput.

## Bottlenecks and operating limits

REST can become chatty; gRPC may complicate browser/proxy interoperability; GraphQL query fanout and expensive nested fields can overload backends; WebSockets create connection-state and reconnect storms. Track p95/p99 latency, queue age, saturation, skew by key/tenant/region, and recovery backlog. Capacity headroom should include failover load, background repair, and deploy-time overlap.

## Failure handling and recovery

Apply deadlines, rate limits, query-cost limits, schema evolution checks, reconnect backoff, and idempotency for retried commands. Drain WebSocket connections deliberately and resume from a cursor after reconnect. Test this behavior with an explicit failure exercise: loss of one node or zone, delayed dependencies, malformed input, and a cold recovery path. Preserve enough logs or snapshots to rebuild derived state and confirm restoration with checksums or business-level reconciliation.

## Consistency and availability trade-offs

REST can leverage broad HTTP caching; gRPC optimizes typed internal calls but needs gateway support; GraphQL enables flexible reads at the cost of server guardrails; WebSockets improve push latency but not durable delivery. Use queues for durable events. State the guarantee at the operation boundary: what is acknowledged, what can be stale, and what happens during a partition. Favor bounded degradation over unbounded retries.

## Key alternatives

SSE for one-way server push; long polling for simple sparse updates; REST plus webhooks for asynchronous callbacks; message bus behind any real-time transport. Compare alternatives against the same workload, SLO, failure model, staffing, and migration cost. A simpler single-region or single-database design is often preferable until measured constraints justify distribution.

## Protocol selection rules

REST suits stable resource APIs, broad tooling, and cacheable reads. gRPC suits typed high-volume service-to-service calls and streaming, with browser/gateway complexity to account for. GraphQL helps clients aggregate heterogeneous UI data, but demands query-cost limits, authorization at field boundaries, and a caching plan. WebSockets suit interactive duplex traffic; use a queue or SSE when durable delivery or one-way push is sufficient. A checkout might expose REST commands, publish durable events to a queue/log, use gRPC for synchronous inventory checks, and push status over WebSockets.

## Design checklist

- Identify the source of truth, request/ordering key, and idempotency boundary.
- Estimate average and peak load with units; account for replication, indexes, retries, and skew.
- Set timeouts, retry limits, overload behavior, and recovery objectives.
- Validate observability, backups, restore procedures, and safe schema/configuration rollout.
