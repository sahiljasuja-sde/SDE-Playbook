---
title: "Distributed Rate-Limiting Algorithms"
order: 4
---

# Distributed Rate-Limiting Algorithms

Token bucket supports bursts at a controlled long-term rate; leaky bucket smooths output; fixed and sliding windows are simpler counters with different boundary errors. Distributed enforcement must state whether limits are strict, approximate, per-key, and fail-open.

## Architecture

```mermaid
flowchart LR
  C[Requests] --> G[API replicas]
  G --> L[Limiter operation]
  L -->|allow| S[Service]
  L -->|deny| X[429 response]
  L --> K[(Shared counter or token state)]
```

## Example capacity estimate

Assume 20,000 requests/s across 100 gateway replicas and 1 million active identities. A central decision per request means 20,000 limiter ops/s; local 100-token leases reduce shared writes but may overshoot by at most about 10,000 tokens if every replica independently exhausts a lease.

## Design details

Token bucket supports bursts at a controlled long-term rate; leaky bucket smooths output; fixed and sliding windows are simpler counters with different boundary errors. Distributed enforcement must state whether limits are strict, approximate, per-key, and fail-open. The system should make ownership explicit: which component is authoritative, which data is derived, and which work can be retried. Separate the synchronous user-visible path from asynchronous enrichment or repair. Define a measurable service objective for latency, correctness, and recovery rather than sizing only for average throughput.

## Bottlenecks and operating limits

A hot account or global counter becomes a serialization point; network round trips can dominate latency. Clock skew and failover can reset or double-spend quota. Track p95/p99 latency, queue age, saturation, skew by key/tenant/region, and recovery backlog. Capacity headroom should include failover load, background repair, and deploy-time overlap.

## Failure handling and recovery

Use atomic scripts/transactions for shared state, short leases with bounded overshoot, sharded counters, TTL cleanup, and an explicit fail-open policy for low-risk endpoints. Return Retry-After and monitor denied vs. backend errors. Test this behavior with an explicit failure exercise: loss of one node or zone, delayed dependencies, malformed input, and a cold recovery path. Preserve enough logs or snapshots to rebuild derived state and confirm restoration with checksums or business-level reconciliation.

## Consistency and availability trade-offs

Strict global quotas trade availability and latency for precision. Local or leased quotas preserve service availability but allow bounded overrun; per-region limits may temporarily oversubscribe global policy. State the guarantee at the operation boundary: what is acknowledged, what can be stale, and what happens during a partition. Favor bounded degradation over unbounded retries.

## Key alternatives

Token bucket for burst tolerance; sliding log for exact narrow windows; sliding counter for approximate windows; concurrency limits for work-in-progress rather than request rate. Compare alternatives against the same workload, SLO, failure model, staffing, and migration cost. A simpler single-region or single-database design is often preferable until measured constraints justify distribution.

## Design checklist

- Identify the source of truth, request/ordering key, and idempotency boundary.
- Estimate average and peak load with units; account for replication, indexes, retries, and skew.
- Set timeouts, retry limits, overload behavior, and recovery objectives.
- Validate observability, backups, restore procedures, and safe schema/configuration rollout.
