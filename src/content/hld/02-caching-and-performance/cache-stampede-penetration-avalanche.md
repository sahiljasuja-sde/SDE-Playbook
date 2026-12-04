---
title: "Cache Stampede, Penetration, and Avalanche"
order: 3
---

# Cache Stampede, Penetration, and Avalanche

A stampede is concurrent refill of an expired hot key; penetration is repeated lookup of absent keys; avalanche is many expirations or cache loss at once. These distinct causes require distinct controls.

## Architecture

```mermaid
flowchart LR
  R[Concurrent requests] --> C[Cache lookup]
  C -->|miss| F[Single-flight or lease]
  F --> D[(Origin database)]
  D --> C
  N[Negative cache / Bloom filter] --> C
```

## Example capacity estimate

Assume a hot key receives 4,000 requests/s and takes 200 ms to regenerate. Uncoordinated misses can trigger about 800 concurrent origin computations (4,000 × 0.2 s). Single-flight can reduce that to roughly one per process or lease owner.

## Design details

A stampede is concurrent refill of an expired hot key; penetration is repeated lookup of absent keys; avalanche is many expirations or cache loss at once. These distinct causes require distinct controls. The system should make ownership explicit: which component is authoritative, which data is derived, and which work can be retried. Separate the synchronous user-visible path from asynchronous enrichment or repair. Define a measurable service objective for latency, correctness, and recovery rather than sizing only for average throughput.

## Bottlenecks and operating limits

A single-flight lock can itself become a hotspot; Bloom filters have false positives; overly long negative TTL hides newly created records. Broad expiry can overload the origin even if no individual key is hot. Track p95/p99 latency, queue age, saturation, skew by key/tenant/region, and recovery backlog. Capacity headroom should include failover load, background repair, and deploy-time overlap.

## Failure handling and recovery

Use per-key request coalescing, bounded stale-while-revalidate, negative TTLs, probabilistic early refresh, TTL jitter, and origin bulkheads. After total cache loss, ramp traffic and warm only high-value keys. Test this behavior with an explicit failure exercise: loss of one node or zone, delayed dependencies, malformed input, and a cold recovery path. Preserve enough logs or snapshots to rebuild derived state and confirm restoration with checksums or business-level reconciliation.

## Consistency and availability trade-offs

Serving stale data improves availability but weakens freshness. Fail-closed misses protect correctness-sensitive lookups but risk outage; rate-limited fallback balances source protection with degraded service. State the guarantee at the operation boundary: what is acknowledged, what can be stale, and what happens during a partition. Favor bounded degradation over unbounded retries.

## Key alternatives

Precompute hot values; add randomized TTL; use leases; deploy admission policies; use a Bloom filter only for high-volume negative lookups with a rebuild plan. Compare alternatives against the same workload, SLO, failure model, staffing, and migration cost. A simpler single-region or single-database design is often preferable until measured constraints justify distribution.

## Design checklist

- Identify the source of truth, request/ordering key, and idempotency boundary.
- Estimate average and peak load with units; account for replication, indexes, retries, and skew.
- Set timeouts, retry limits, overload behavior, and recovery objectives.
- Validate observability, backups, restore procedures, and safe schema/configuration rollout.
