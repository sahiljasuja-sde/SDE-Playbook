---
title: "Distributed Transactions: 2PC and Saga"
order: 3
---

# Distributed Transactions: 2PC and Saga

Two-phase commit asks a coordinator to prepare participants, then commit or abort; prepared participants may block if the coordinator is unavailable. A saga decomposes a long workflow into local transactions with compensations, accepting that intermediate states are visible.

## Architecture

```mermaid
flowchart LR
  C[Coordinator] --> P[Prepare participants]
  P -->|all prepared| D{Commit decision}
  D -->|commit| A[Participant A]
  D -->|commit| B[Participant B]
  D -->|failure| X[Abort or compensation]
  X --> S[Saga orchestrator]
```

## Example capacity estimate

Assume an order calls inventory, payment, and shipping services; at 300 orders/s and 200 ms participant latency, synchronous orchestration occupies about 60 concurrent workflows (Little’s law: rate × latency), excluding retries and tail latency. Set deadlines and concurrency budgets accordingly.

## Design details

Two-phase commit asks a coordinator to prepare participants, then commit or abort; prepared participants may block if the coordinator is unavailable. A saga decomposes a long workflow into local transactions with compensations, accepting that intermediate states are visible. The system should make ownership explicit: which component is authoritative, which data is derived, and which work can be retried. Separate the synchronous user-visible path from asynchronous enrichment or repair. Define a measurable service objective for latency, correctness, and recovery rather than sizing only for average throughput.

## Bottlenecks and operating limits

2PC coordinator or participant failure can leave prepared locks; saga compensation may fail or be semantically impossible. Retry storms and duplicate callbacks create inconsistent workflow state. Track p95/p99 latency, queue age, saturation, skew by key/tenant/region, and recovery backlog. Capacity headroom should include failover load, background repair, and deploy-time overlap.

## Failure handling and recovery

Persist coordinator decisions and saga state, make each step idempotent, use an outbox/inbox, and provide retries plus manual repair for exhausted compensations. Reconcile workflow state against each participant after recovery. Test this behavior with an explicit failure exercise: loss of one node or zone, delayed dependencies, malformed input, and a cold recovery path. Preserve enough logs or snapshots to rebuild derived state and confirm restoration with checksums or business-level reconciliation.

## Consistency and availability trade-offs

2PC provides atomic commit if all participants honor the protocol but reduces availability and may block. Saga improves local availability but exposes intermediate state and only approximates rollback through compensation. State the guarantee at the operation boundary: what is acknowledged, what can be stale, and what happens during a partition. Favor bounded degradation over unbounded retries.

## Key alternatives

Single database transaction when possible; transactional outbox with async consumers; TCC reservations; workflow engine for long-running business processes. Compare alternatives against the same workload, SLO, failure model, staffing, and migration cost. A simpler single-region or single-database design is often preferable until measured constraints justify distribution.

## Design checklist

- Identify the source of truth, request/ordering key, and idempotency boundary.
- Estimate average and peak load with units; account for replication, indexes, retries, and skew.
- Set timeouts, retry limits, overload behavior, and recovery objectives.
- Validate observability, backups, restore procedures, and safe schema/configuration rollout.
