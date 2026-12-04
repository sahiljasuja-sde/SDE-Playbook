---
title: "DNS and CDN"
order: 1
---

# DNS and CDN

Resolve a hostname to a nearby edge, then use a cache hierarchy to serve static and cacheable dynamic content close to users. DNS steers at coarse geographic/health granularity; CDN request routing and origin shielding handle per-request delivery.

## Architecture

```mermaid
flowchart LR
  U[Client] --> R[Recursive DNS]
  R -->|Geo or health answer| E[CDN edge]
  E -->|cache miss| S[Shield or regional cache]
  S --> O[Origin service]
```

## Example capacity estimate

Assume 2,000,000 daily users × 20 requests/user = 40,000,000 requests/day, or about 463 average requests/s. At a 90% edge hit ratio, origin sees roughly 46 average requests/s; a 10× peak yields about 463 origin requests/s. A 1 MiB asset fetched 1 million times/day is 1 TiB/day before caching.

## Design details

Resolve a hostname to a nearby edge, then use a cache hierarchy to serve static and cacheable dynamic content close to users. DNS steers at coarse geographic/health granularity; CDN request routing and origin shielding handle per-request delivery. The system should make ownership explicit: which component is authoritative, which data is derived, and which work can be retried. Separate the synchronous user-visible path from asynchronous enrichment or repair. Define a measurable service objective for latency, correctness, and recovery rather than sizing only for average throughput.

## Bottlenecks and operating limits

Cache-key cardinality and low hit ratio can overwhelm origin; large objects and synchronized expiry create egress and refill spikes. DNS TTLs also delay steering changes. Track p95/p99 latency, queue age, saturation, skew by key/tenant/region, and recovery backlog. Capacity headroom should include failover load, background repair, and deploy-time overlap.

## Failure handling and recovery

Use origin shielding, request coalescing, stale-while-revalidate, bounded TTL jitter, and warm critical objects. On origin failure serve stale eligible content; health-check failover must avoid routing every edge to an already saturated backup. Test this behavior with an explicit failure exercise: loss of one node or zone, delayed dependencies, malformed input, and a cold recovery path. Preserve enough logs or snapshots to rebuild derived state and confirm restoration with checksums or business-level reconciliation.

## Consistency and availability trade-offs

DNS answers and edge objects are eventually updated within their TTL/invalidation windows. Short TTL improves failover/freshness but raises resolver load and may not override client caching. State the guarantee at the operation boundary: what is acknowledged, what can be stale, and what happens during a partition. Favor bounded degradation over unbounded retries.

## Key alternatives

Anycast or DNS-based steering; regional reverse-proxy caches; private edge caches; direct origin for non-cacheable personalized data. Compare alternatives against the same workload, SLO, failure model, staffing, and migration cost. A simpler single-region or single-database design is often preferable until measured constraints justify distribution.

## Design checklist

- Identify the source of truth, request/ordering key, and idempotency boundary.
- Estimate average and peak load with units; account for replication, indexes, retries, and skew.
- Set timeouts, retry limits, overload behavior, and recovery objectives.
- Validate observability, backups, restore procedures, and safe schema/configuration rollout.
