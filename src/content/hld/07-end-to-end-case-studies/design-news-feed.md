---
title: "Design a News Feed"
order: 4
---

# Design a News Feed

Combine content creation, social graph, ranking, and pagination to deliver a personalized feed. Fanout-on-write favors low-latency reads for ordinary users; fanout-on-read avoids huge write amplification for high-follower authors.

## Architecture

```mermaid
flowchart LR
  A[Author] --> P[Post service]
  P --> D[(Post store)]
  P --> E[Event stream]
  E --> F[Fanout workers]
  F --> I[(User inboxes)]
  U[Reader] --> Q[Feed API]
  Q --> I
  Q --> R[Ranker] --> U
```

## Example capacity estimate

Assume 50 million daily readers × 30 feed opens/day = 1.5 billion opens/day, about 17,400/s average and ~87,000/s at 5× peak. If 70% are cache-served, backend read target is ~26,100/s peak. A celebrity post to 10 million followers creates up to 10 million fanout tasks.

## Design details

Combine content creation, social graph, ranking, and pagination to deliver a personalized feed. Fanout-on-write favors low-latency reads for ordinary users; fanout-on-read avoids huge write amplification for high-follower authors. The system should make ownership explicit: which component is authoritative, which data is derived, and which work can be retried. Separate the synchronous user-visible path from asynchronous enrichment or repair. Define a measurable service objective for latency, correctness, and recovery rather than sizing only for average throughput.

## Bottlenecks and operating limits

Celebrity fanout, ranking feature freshness, cache invalidation, feed pagination drift, and graph updates are major costs. Large fanout jobs compete with interactive delivery. Track p95/p99 latency, queue age, saturation, skew by key/tenant/region, and recovery backlog. Capacity headroom should include failover load, background repair, and deploy-time overlap.

## Failure handling and recovery

Use hybrid fanout thresholds, queue and rate-limit bulk propagation, cursor-based pagination, deduplicate post IDs, and fall back to pull for delayed inbox entries. Rebuild feeds from post and graph events when a projection is lost. Test this behavior with an explicit failure exercise: loss of one node or zone, delayed dependencies, malformed input, and a cold recovery path. Preserve enough logs or snapshots to rebuild derived state and confirm restoration with checksums or business-level reconciliation.

## Consistency and availability trade-offs

Feed membership and ranking can be eventually consistent; post creation should be durable before fanout. Strongly consistent inbox writes at global scale increase latency and cost without guaranteeing a perfectly current ranking. State the guarantee at the operation boundary: what is acknowledged, what can be stale, and what happens during a partition. Favor bounded degradation over unbounded retries.

## Key alternatives

Fanout-on-write for small audiences; fanout-on-read for celebrities; hybrid precomputed candidates plus online ranking; chronological feed as a degraded mode. Compare alternatives against the same workload, SLO, failure model, staffing, and migration cost. A simpler single-region or single-database design is often preferable until measured constraints justify distribution.

## Design checklist

- Identify the source of truth, request/ordering key, and idempotency boundary.
- Estimate average and peak load with units; account for replication, indexes, retries, and skew.
- Set timeouts, retry limits, overload behavior, and recovery objectives.
- Validate observability, backups, restore procedures, and safe schema/configuration rollout.
