---
title: "Design a URL Shortener"
order: 1
---

# Design a URL Shortener

Create a short code, redirect quickly, support expiration and abuse controls, and measure click analytics without putting analytics in the redirect critical path. Keep custom aliases and code collisions explicit.

## Architecture

```mermaid
flowchart LR
  C[Client] --> A[Create API]
  A --> G[Code generator]
  G --> D[(Mapping store)]
  C --> R[Redirect edge]
  R -->|code lookup| K[(Cache)]
  K --> D
  R --> E[Click event stream]
```

## Example capacity estimate

Assume 10 million new links/day and 100 million redirects/day: about 116 creates/s and 1,157 redirects/s on average. At 10× peak, plan ~11,600 reads/s. A 32-byte mapping key/value payload is only a lower bound; indexes, metadata, replication, and cache entries add overhead.

## Design details

Create a short code, redirect quickly, support expiration and abuse controls, and measure click analytics without putting analytics in the redirect critical path. Keep custom aliases and code collisions explicit. The system should make ownership explicit: which component is authoritative, which data is derived, and which work can be retried. Separate the synchronous user-visible path from asynchronous enrichment or repair. Define a measurable service objective for latency, correctness, and recovery rather than sizing only for average throughput.

## Bottlenecks and operating limits

Hot links, cache misses during viral traffic, abuse scans, custom-alias collisions, and analytics fanout can throttle the primary store. Redirect latency is sensitive to extra synchronous dependencies. Track p95/p99 latency, queue age, saturation, skew by key/tenant/region, and recovery backlog. Capacity headroom should include failover load, background repair, and deploy-time overlap.

## Failure handling and recovery

Generate IDs with collision-safe uniqueness, cache hot mappings, rate-limit creation, retain a fallback read path, and enqueue analytics asynchronously. If analytics fails, redirects still succeed; retry events by immutable click ID. Test this behavior with an explicit failure exercise: loss of one node or zone, delayed dependencies, malformed input, and a cold recovery path. Preserve enough logs or snapshots to rebuild derived state and confirm restoration with checksums or business-level reconciliation.

## Consistency and availability trade-offs

Mapping creation needs uniqueness/atomic claim; redirect reads can tolerate short cache staleness except after deletion or abuse takedown. Regional caches increase availability but delay global invalidation. State the guarantee at the operation boundary: what is acknowledged, what can be stale, and what happens during a partition. Favor bounded degradation over unbounded retries.

## Key alternatives

Random IDs vs. base62 database IDs; database sequence vs. distributed ID generator; 301 vs. 302 based on caching/analytics needs; edge KV for lookup vs. relational storage for ownership and audit. Compare alternatives against the same workload, SLO, failure model, staffing, and migration cost. A simpler single-region or single-database design is often preferable until measured constraints justify distribution.

## Design checklist

- Identify the source of truth, request/ordering key, and idempotency boundary.
- Estimate average and peak load with units; account for replication, indexes, retries, and skew.
- Set timeouts, retry limits, overload behavior, and recovery objectives.
- Validate observability, backups, restore procedures, and safe schema/configuration rollout.
