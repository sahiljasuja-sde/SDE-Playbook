---
title: "Distributed Locking and Redlock-Style Leases"
order: 5
---

# Distributed Locking and Redlock-Style Leases

A distributed lock attempts to grant temporary exclusive ownership. A lease expires even if the holder is paused, so a lock alone cannot prevent an old owner from writing after another owner acquires it. Fencing tokens checked by the protected resource are the stronger defense.

## Architecture

```mermaid
flowchart LR
  A[Client A] --> L1[Lock node 1]
  A --> L2[Lock node 2]
  A --> L3[Lock node 3]
  L1 --> Q[Quorum lease]
  L2 --> Q
  L3 --> Q
  Q -->|fencing token| D[(Protected resource)]
  B[Client B after expiry] --> D
```

## Example capacity estimate

Assume 2,000 lock attempts/s with 30 ms lease acquisition round trip: roughly 60 concurrent acquisition workflows on average. A 10 s lease can also strand a resource for close to 10 s after client crash unless expiry and renewal behavior is carefully bounded.

## Design details

A distributed lock attempts to grant temporary exclusive ownership. A lease expires even if the holder is paused, so a lock alone cannot prevent an old owner from writing after another owner acquires it. Fencing tokens checked by the protected resource are the stronger defense. The system should make ownership explicit: which component is authoritative, which data is derived, and which work can be retried. Separate the synchronous user-visible path from asynchronous enrichment or repair. Define a measurable service objective for latency, correctness, and recovery rather than sizing only for average throughput.

## Bottlenecks and operating limits

Pause-the-world clients, clock drift, network partitions, renewal storms, and stale holders can violate assumptions. Lock service throughput can bottleneck all protected work. Track p95/p99 latency, queue age, saturation, skew by key/tenant/region, and recovery backlog. Capacity headroom should include failover load, background repair, and deploy-time overlap.

## Failure handling and recovery

Set bounded leases and renewal deadlines, include monotonically increasing fencing tokens in writes, make operations idempotent, and fail closed for unsafe actions. Release is best-effort; expiry and stale-token rejection must recover safely. Test this behavior with an explicit failure exercise: loss of one node or zone, delayed dependencies, malformed input, and a cold recovery path. Preserve enough logs or snapshots to rebuild derived state and confirm restoration with checksums or business-level reconciliation.

## Consistency and availability trade-offs

A lock service may report a lease while a paused client still believes it owns it. Quorum acquisition improves partition behavior but does not make arbitrary resource writes safe without fencing. State the guarantee at the operation boundary: what is acknowledged, what can be stale, and what happens during a partition. Favor bounded degradation over unbounded retries.

## Key alternatives

Database row locks or unique constraints for transactional data; partition ownership with consensus; optimistic concurrency/version checks; queue-based single-consumer ownership. Compare alternatives against the same workload, SLO, failure model, staffing, and migration cost. A simpler single-region or single-database design is often preferable until measured constraints justify distribution.

## Design checklist

- Identify the source of truth, request/ordering key, and idempotency boundary.
- Estimate average and peak load with units; account for replication, indexes, retries, and skew.
- Set timeouts, retry limits, overload behavior, and recovery objectives.
- Validate observability, backups, restore procedures, and safe schema/configuration rollout.
