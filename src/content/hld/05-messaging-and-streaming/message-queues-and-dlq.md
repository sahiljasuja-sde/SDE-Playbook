---
title: "Message Queues and Dead-Letter Queues"
order: 2
---

# Message Queues and Dead-Letter Queues

A queue decouples producers from workers and absorbs bursts. Visibility timeouts, acknowledgements, retry policy, ordering, and dead-letter routing define its actual delivery behavior; “exactly once” should be interpreted at a specific boundary.

## Architecture

```mermaid
flowchart LR
  P[Producer] --> Q[(Work queue)]
  Q --> W[Worker]
  W -->|ack after commit| D[(Result store)]
  W -->|retryable failure| Q
  W -->|attempt limit reached| X[(Dead-letter queue)]
  X --> R[Replay or repair]
```

## Example capacity estimate

Assume 6,000 tasks/s with average processing time 250 ms: about 1,500 in-flight workers are needed at 100% utilization (Little’s law); at target 70% utilization plan about 2,150 concurrent slots. Include retry traffic in the arrival rate.

## Design details

A queue decouples producers from workers and absorbs bursts. Visibility timeouts, acknowledgements, retry policy, ordering, and dead-letter routing define its actual delivery behavior; “exactly once” should be interpreted at a specific boundary. The system should make ownership explicit: which component is authoritative, which data is derived, and which work can be retried. Separate the synchronous user-visible path from asynchronous enrichment or repair. Define a measurable service objective for latency, correctness, and recovery rather than sizing only for average throughput.

## Bottlenecks and operating limits

Poison messages, retry amplification, uneven visibility timeout, and consumer scaling lag can make queue depth grow without bound. DLQs can become silent data graveyards. Track p95/p99 latency, queue age, saturation, skew by key/tenant/region, and recovery backlog. Capacity headroom should include failover load, background repair, and deploy-time overlap.

## Failure handling and recovery

Use exponential backoff with jitter, max receive counts, idempotency keys, visibility extension for long tasks, and alarms on age/depth/DLQ growth. Re-drive only after root cause fix and at a controlled rate. Test this behavior with an explicit failure exercise: loss of one node or zone, delayed dependencies, malformed input, and a cold recovery path. Preserve enough logs or snapshots to rebuild derived state and confirm restoration with checksums or business-level reconciliation.

## Consistency and availability trade-offs

At-least-once delivery is common, so duplicate side effects need idempotency. FIFO/ordered queues reduce concurrency and can limit availability under a hot group. Acknowledging before commit risks loss. State the guarantee at the operation boundary: what is acknowledged, what can be stale, and what happens during a partition. Favor bounded degradation over unbounded retries.

## Key alternatives

Append-only stream for replay/fan-out; scheduled jobs for time-based work; direct RPC for bounded synchronous tasks; broker routing when complex topic patterns matter. Compare alternatives against the same workload, SLO, failure model, staffing, and migration cost. A simpler single-region or single-database design is often preferable until measured constraints justify distribution.

## Design checklist

- Identify the source of truth, request/ordering key, and idempotency boundary.
- Estimate average and peak load with units; account for replication, indexes, retries, and skew.
- Set timeouts, retry limits, overload behavior, and recovery objectives.
- Validate observability, backups, restore procedures, and safe schema/configuration rollout.
