---
title: "Design a Notification System"
order: 3
---

# Design a Notification System

Accept notification intent, apply user preferences and policy, schedule by channel, deliver with provider adapters, and record attempts. Separate acceptance from external delivery because email, SMS, and push providers have independent availability and rate limits.

## Architecture

```mermaid
flowchart LR
  P[Product services] --> I[Notification API]
  I --> Q[(Durable queue)]
  Q --> R[Preference and template worker]
  R --> D{Channel router}
  D --> E[Email provider]
  D --> S[SMS provider]
  D --> U[Push provider]
  R --> L[(Delivery ledger)]
```

## Example capacity estimate

Assume 20 million notifications/day = 231/s average; peak 20× is ~4,630/s. If 30% use SMS, peak SMS volume is ~1,390/s, which may exceed provider quotas; queueing and per-provider token buckets are required. Estimate payload/storage separately from provider billing.

## Design details

Accept notification intent, apply user preferences and policy, schedule by channel, deliver with provider adapters, and record attempts. Separate acceptance from external delivery because email, SMS, and push providers have independent availability and rate limits. The system should make ownership explicit: which component is authoritative, which data is derived, and which work can be retried. Separate the synchronous user-visible path from asynchronous enrichment or repair. Define a measurable service objective for latency, correctness, and recovery rather than sizing only for average throughput.

## Bottlenecks and operating limits

Provider quotas, invalid endpoints, retry storms, template rendering, duplicate sends, and priority starvation are bottlenecks. A shared queue lets bulk campaigns delay security alerts. Track p95/p99 latency, queue age, saturation, skew by key/tenant/region, and recovery backlog. Capacity headroom should include failover load, background repair, and deploy-time overlap.

## Failure handling and recovery

Use durable enqueue before returning accepted, idempotency keys, channel-specific retry/backoff and DLQs, endpoint suppression, and priority queues. Circuit-break unhealthy providers; re-drive failed messages only after correcting cause and honoring expiration. Test this behavior with an explicit failure exercise: loss of one node or zone, delayed dependencies, malformed input, and a cold recovery path. Preserve enough logs or snapshots to rebuild derived state and confirm restoration with checksums or business-level reconciliation.

## Consistency and availability trade-offs

Acceptance can be strongly durable while delivery is eventually consistent. Exactly-once external delivery cannot generally be guaranteed across network timeouts; use provider idempotency where available and suppress duplicate-sensitive notifications. State the guarantee at the operation boundary: what is acknowledged, what can be stale, and what happens during a partition. Favor bounded degradation over unbounded retries.

## Key alternatives

Pull workers vs. provider webhooks; per-channel queues; scheduled delivery service; outbox from product databases; provider failover vs. multi-provider complexity. Compare alternatives against the same workload, SLO, failure model, staffing, and migration cost. A simpler single-region or single-database design is often preferable until measured constraints justify distribution.

## Design checklist

- Identify the source of truth, request/ordering key, and idempotency boundary.
- Estimate average and peak load with units; account for replication, indexes, retries, and skew.
- Set timeouts, retry limits, overload behavior, and recovery objectives.
- Validate observability, backups, restore procedures, and safe schema/configuration rollout.
