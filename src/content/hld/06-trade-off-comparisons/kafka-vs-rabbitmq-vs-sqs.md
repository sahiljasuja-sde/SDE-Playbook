---
title: "Kafka vs. RabbitMQ vs. SQS"
order: 2
---

# Kafka vs. RabbitMQ vs. SQS

Compare a retained partitioned log, a brokered work/routing queue, and a managed queue by replay horizon, ordering scope, routing, throughput shape, operations, and consumer scaling. Preserve duplicate safety in all three.

## Architecture

```mermaid
flowchart LR
  P[Producer] --> K[(Kafka-like log)] --> C[Independent replay consumers]
  P --> R[(RabbitMQ-like broker)] --> W[Task workers]
  P --> S[(Managed SQS-like queue)] --> W2[Elastic worker pool]
  W --> D[(Idempotent result)]
```

## Example capacity estimate

Assume 50,000 1 KiB events/s. A retained stream writes about 49 MiB/s logical data; at 7 days that is roughly 28 TiB logical before replication/overhead. A task queue at the same rate instead needs sufficient worker concurrency and queue-age control; retention calculations differ by product semantics.

## Design details

Compare a retained partitioned log, a brokered work/routing queue, and a managed queue by replay horizon, ordering scope, routing, throughput shape, operations, and consumer scaling. Preserve duplicate safety in all three. The system should make ownership explicit: which component is authoritative, which data is derived, and which work can be retried. Separate the synchronous user-visible path from asynchronous enrichment or repair. Define a measurable service objective for latency, correctness, and recovery rather than sizing only for average throughput.

## Bottlenecks and operating limits

Log systems face partition skew, retention disk, and rebalances. Broker queues face unacked-message buildup and routing hotspots. Managed queues still face polling cost, visibility-timeout tuning, duplicate delivery, and service quotas. Track p95/p99 latency, queue age, saturation, skew by key/tenant/region, and recovery backlog. Capacity headroom should include failover load, background repair, and deploy-time overlap.

## Failure handling and recovery

Use producer confirms/appropriate acknowledgements, idempotent consumers, bounded retry/backoff, DLQ alarms, and explicit replay procedures. For a log, retain enough data for recovery; for queues, cap poison retries and drain safely after worker outage. Test this behavior with an explicit failure exercise: loss of one node or zone, delayed dependencies, malformed input, and a cold recovery path. Preserve enough logs or snapshots to rebuild derived state and confirm restoration with checksums or business-level reconciliation.

## Consistency and availability trade-offs

Kafka offers independent offset-based replay and partition ordering; RabbitMQ-like brokers provide routing and acknowledgement semantics; SQS-like services reduce broker operations but expose service-specific delivery and ordering limits. Verify semantics for the chosen configuration. State the guarantee at the operation boundary: what is acknowledged, what can be stale, and what happens during a partition. Favor bounded degradation over unbounded retries.

## Key alternatives

Kafka for event history and multi-subscriber replay; RabbitMQ for complex routing and task handoff; SQS for managed elastic decoupling; direct RPC for low-latency bounded calls. Compare alternatives against the same workload, SLO, failure model, staffing, and migration cost. A simpler single-region or single-database design is often preferable until measured constraints justify distribution.

## Preserved selection guidance

| Option | Delivery/history shape | Good fit | Main trade-off |
|---|---|---|---|
| Kafka-like log | Partitioned append-only history with independent consumer offsets and replay. | Event streams, analytics, multiple subscribers, and replay. | Operational and consumer ownership complexity; partition key controls ordering. |
| RabbitMQ-like broker | Brokered queues, acknowledgements, and flexible routing. | Immediate task dispatch and routing in an operated platform. | Usually less suited to long replay-oriented history. |
| SQS-like managed queue | Managed queue with elastic worker pools and service-defined semantics. | Cloud decoupling where reduced broker operations matter. | Polling, ordering, replay, and quotas depend on service mode. |

Retries need jitter, exponential backoff, budgets, and a dead-letter strategy. At-least-once processing needs idempotency or deduplication; ordering is usually scoped to a partition or queue rather than the whole system.

## Design checklist

- Identify the source of truth, request/ordering key, and idempotency boundary.
- Estimate average and peak load with units; account for replication, indexes, retries, and skew.
- Set timeouts, retry limits, overload behavior, and recovery objectives.
- Validate observability, backups, restore procedures, and safe schema/configuration rollout.
