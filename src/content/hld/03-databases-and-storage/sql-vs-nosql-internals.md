---
title: "SQL vs. NoSQL Internals"
order: 1
---

# SQL vs. NoSQL Internals

Relational engines organize rows, indexes, constraints, and transactions around schemas and query plans. NoSQL spans key-value, document, wide-column, and graph models; its internal tradeoffs vary, so evaluate access patterns and guarantees rather than treating it as one category.

## Architecture

```mermaid
flowchart LR
  App[Application] --> Tx[Transaction or request]
  Tx --> P[Planner or partition router]
  P --> L[WAL, log, or storage engine]
  L --> D[(Pages, segments, or replicas)]
```

## Example capacity estimate

Assume 3,000 writes/s at 2 KiB logical row size: 6 MiB/s logical payload before indexes, WAL, replication, and compaction. With 3 replicas, network payload alone may approach 18 MiB/s depending on write path. Benchmark representative indexes and transaction mix.

## Design details

Relational engines organize rows, indexes, constraints, and transactions around schemas and query plans. NoSQL spans key-value, document, wide-column, and graph models; its internal tradeoffs vary, so evaluate access patterns and guarantees rather than treating it as one category. The system should make ownership explicit: which component is authoritative, which data is derived, and which work can be retried. Separate the synchronous user-visible path from asynchronous enrichment or repair. Define a measurable service objective for latency, correctness, and recovery rather than sizing only for average throughput.

## Bottlenecks and operating limits

Indexes amplify writes and storage; hot partitions serialize traffic; compaction and vacuum compete with foreground work. Ad-hoc queries can defeat a partition-oriented schema. Track p95/p99 latency, queue age, saturation, skew by key/tenant/region, and recovery backlog. Capacity headroom should include failover load, background repair, and deploy-time overlap.

## Failure handling and recovery

Use backups plus point-in-time recovery, replica health gates, tested failover, and query timeouts. For NoSQL, provide repair/reconciliation for divergent replicas; for SQL, monitor WAL, lock waits, and replica lag. Test this behavior with an explicit failure exercise: loss of one node or zone, delayed dependencies, malformed input, and a cold recovery path. Preserve enough logs or snapshots to rebuild derived state and confirm restoration with checksums or business-level reconciliation.

## Consistency and availability trade-offs

SQL often provides multi-row atomicity within a configured scope. NoSQL may offer per-key or tunable consistency. Strong transactions cost coordination; eventual designs need idempotency and reconciliation. State the guarantee at the operation boundary: what is acknowledged, what can be stale, and what happens during a partition. Favor bounded degradation over unbounded retries.

## Key alternatives

Relational for joins and integrity; document for aggregate-shaped records; wide-column for partitioned write histories; key-value for simple lookups; graph for relationship traversals. Compare alternatives against the same workload, SLO, failure model, staffing, and migration cost. A simpler single-region or single-database design is often preferable until measured constraints justify distribution.

## Choosing a data model

| Dimension | SQL | NoSQL families |
|---|---|---|
| Data model | Normalized tables and relations. | Key-value, document, wide-column, or graph structures. |
| Transactions | Mature multi-row transaction options. | Often narrower or application-coordinated; guarantees differ by engine. |
| Query flexibility | Joins and ad-hoc queries. | Usually optimized around declared access patterns. |
| Scaling | Vertical growth, replicas, partitioning, and possibly sharding. | Often designed around partition-native horizontal distribution. |
| Consistency | Strong transactional semantics are commonly available. | Tunable or eventual behavior varies by product and configuration. |

Use relational storage for billing, inventory, and user domains where constraints and joins are valuable; use a partition-oriented family for append-heavy histories with known access keys and accepted consistency semantics. A relational system is not inherently limited to small scale, and a NoSQL label alone does not ensure scalable access patterns.

## Design checklist

- Identify the source of truth, request/ordering key, and idempotency boundary.
- Estimate average and peak load with units; account for replication, indexes, retries, and skew.
- Set timeouts, retry limits, overload behavior, and recovery objectives.
- Validate observability, backups, restore procedures, and safe schema/configuration rollout.
