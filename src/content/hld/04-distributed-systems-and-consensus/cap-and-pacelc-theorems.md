---
title: "CAP and PACELC Theorems"
order: 1
---

# CAP and PACELC Theorems

CAP says that during a network partition, a distributed data system must choose between a consistency guarantee and availability for affected operations; it does not mean every system permanently chooses two of three. PACELC adds that otherwise, systems trade latency against consistency.

## Architecture

```mermaid
flowchart LR
  C[Client write] --> N1[Replica A]
  N1 <-->|network partition| N2[Replica B]
  N1 -->|CP: reject or wait| X[Consistent result]
  N1 -->|AP: accept locally| Y[Available result]
  N1 -->|no partition: latency vs consistency| Z[Quorum coordination]
```

## Example capacity estimate

Assume 3 replicas, 2 AZs plus a third failure domain, 4,000 writes/s, and 5 ms local vs. 40 ms cross-region coordination. A quorum crossing regions can add tens of milliseconds to writes; a local-only write can continue faster but may require later conflict handling.

## Design details

CAP says that during a network partition, a distributed data system must choose between a consistency guarantee and availability for affected operations; it does not mean every system permanently chooses two of three. PACELC adds that otherwise, systems trade latency against consistency. The system should make ownership explicit: which component is authoritative, which data is derived, and which work can be retried. Separate the synchronous user-visible path from asynchronous enrichment or repair. Define a measurable service objective for latency, correctness, and recovery rather than sizing only for average throughput.

## Bottlenecks and operating limits

Partition detection is imperfect; quorum loss, split-brain attempts, and retry storms can compound the outage. Global strong reads and writes create latency and quorum availability constraints. Track p95/p99 latency, queue age, saturation, skew by key/tenant/region, and recovery backlog. Capacity headroom should include failover load, background repair, and deploy-time overlap.

## Failure handling and recovery

Use fencing terms or epochs, bounded leases, quorum health checks, and explicit read/write modes during partition. Restore connectivity gradually, reconcile divergent versions, and never rely on “exactly once” network behavior. Test this behavior with an explicit failure exercise: loss of one node or zone, delayed dependencies, malformed input, and a cold recovery path. Preserve enough logs or snapshots to rebuild derived state and confirm restoration with checksums or business-level reconciliation.

## Consistency and availability trade-offs

Strong consistency may reject or delay operations on the minority side; eventual consistency allows progress but needs conflict resolution. Availability is per operation and client-visible semantics, not a binary product label. State the guarantee at the operation boundary: what is acknowledged, what can be stale, and what happens during a partition. Favor bounded degradation over unbounded retries.

## Key alternatives

Quorum replication for shared truth; local writes with CRDT/merge for collaborative state; single-writer per key; asynchronous multi-region replicas for read locality. Compare alternatives against the same workload, SLO, failure model, staffing, and migration cost. A simpler single-region or single-database design is often preferable until measured constraints justify distribution.

## Design checklist

- Identify the source of truth, request/ordering key, and idempotency boundary.
- Estimate average and peak load with units; account for replication, indexes, retries, and skew.
- Set timeouts, retry limits, overload behavior, and recovery objectives.
- Validate observability, backups, restore procedures, and safe schema/configuration rollout.
