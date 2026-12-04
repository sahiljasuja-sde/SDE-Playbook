---
title: "Database Comparison Matrix"
order: 1
---

# Database Comparison Matrix

Select a database from query shape, transaction scope, consistency, write pattern, operational capability, and recovery objective—not a generic “fastest” ranking. The matrix below preserves the prior comparison notes while adding the internals and failure assumptions needed to apply them.

## Architecture

```mermaid
flowchart LR
  A[Access pattern] --> D{Data needs}
  D -->|joins and constraints| P[(Relational SQL)]
  D -->|partition-key history| W[(Wide-column)]
  D -->|key-value scale| K[(Managed key-value)]
  D -->|relationships| G[(Graph store)]
  P --> C[Cache or read model]
  W --> C
```

## Example capacity estimate

Assume storefront peak 2,000 order writes/s and 20,000 catalog reads/s. A relational primary may own orders and constraints; read replicas plus cache can absorb catalog traffic. If each order is 3 KiB, logical order writes are ~5.9 MiB/s before WAL/index/replication overhead. Treat this as a sizing prompt, not a vendor benchmark.

## Design details

Select a database from query shape, transaction scope, consistency, write pattern, operational capability, and recovery objective—not a generic “fastest” ranking. The matrix below preserves the prior comparison notes while adding the internals and failure assumptions needed to apply them. The system should make ownership explicit: which component is authoritative, which data is derived, and which work can be retried. Separate the synchronous user-visible path from asynchronous enrichment or repair. Define a measurable service objective for latency, correctness, and recovery rather than sizing only for average throughput.

## Bottlenecks and operating limits

Relational joins and indexes consume CPU/write amplification; wide-column partitions can grow too large or become hot; key-value access patterns lock in key/index decisions. Cross-system dual writes create consistency gaps. Track p95/p99 latency, queue age, saturation, skew by key/tenant/region, and recovery backlog. Capacity headroom should include failover load, background repair, and deploy-time overlap.

## Failure handling and recovery

Back up and restore the system of record, monitor replica lag, use an outbox for downstream publication, and keep migrations reversible. Cache loss must not lose truth; replicas are not backups. Test this behavior with an explicit failure exercise: loss of one node or zone, delayed dependencies, malformed input, and a cold recovery path. Preserve enough logs or snapshots to rebuild derived state and confirm restoration with checksums or business-level reconciliation.

## Consistency and availability trade-offs

PostgreSQL: relational integrity, joins, and flexible indexing, but planned sharding may be needed at high scale. Cassandra-like wide-column: high write throughput on known partition access patterns, but limited ad-hoc joins. DynamoDB-like managed key-value: predictable key-based scale and low operations burden, but access patterns/indexes require design. Confirm actual service guarantees in current documentation. State the guarantee at the operation boundary: what is acknowledged, what can be stale, and what happens during a partition. Favor bounded degradation over unbounded retries.

## Key alternatives

Document stores for aggregate reads; graph databases for traversals; search engines for relevance; time-series stores for telemetry; relational partitioning before introducing distributed complexity. Compare alternatives against the same workload, SLO, failure model, staffing, and migration cost. A simpler single-region or single-database design is often preferable until measured constraints justify distribution.

## Preserved comparison notes

| System family | Choose when | Avoid when |
|---|---|---|
| PostgreSQL / relational SQL | User, billing, inventory, and application domains need referential integrity, joins, constraints, or flexible indexing. | A measured design requires distributed write scale that cannot be met with vertical scaling, replicas, or planned partitioning. |
| Cassandra-like wide-column | Append-heavy telemetry or partitioned histories have known access keys and tolerate the configured consistency model. | Workloads need flexible joins, ad-hoc queries, or broad multi-row transactions. |
| DynamoDB-like managed key-value | Key-based access patterns, managed scaling, and low operational burden fit the workload. | Rich joins, unpredictable query patterns, or custom index behavior dominate. |

Actual service limits and consistency guarantees depend on product/configuration; verify current vendor documentation before committing.

## Design checklist

- Identify the source of truth, request/ordering key, and idempotency boundary.
- Estimate average and peak load with units; account for replication, indexes, retries, and skew.
- Set timeouts, retry limits, overload behavior, and recovery objectives.
- Validate observability, backups, restore procedures, and safe schema/configuration rollout.
