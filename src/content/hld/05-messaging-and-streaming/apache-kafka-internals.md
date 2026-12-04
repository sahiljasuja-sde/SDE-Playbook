---
title: "Apache Kafka Internals"
order: 1
---

# Apache Kafka Internals

Kafka-style logs divide a topic into ordered partitions. Producers append records, brokers replicate partition logs, and consumer groups track offsets. Ordering is partition-local; replay and retention are explicit properties. Details below describe common concepts, not exact live vendor implementation guarantees.

## Architecture

```mermaid
flowchart LR
  P[Producer] --> L[Partition leader]
  L --> F1[Replica follower]
  L --> F2[Replica follower]
  L -->|append| D[(Segmented log)]
  D --> C1[Consumer group A]
  D --> C2[Consumer group B]
  C1 --> O[Committed offsets]
```

## Example capacity estimate

Assume 200,000 events/s × 1 KiB = about 195 MiB/s ingress. With replication factor 3, inter-broker replication adds roughly 390 MiB/s of replica traffic in addition to client ingress, before protocol overhead. A 24-partition topic at 8,000 events/s/partition gives 192,000 events/s.

## Design details

Kafka-style logs divide a topic into ordered partitions. Producers append records, brokers replicate partition logs, and consumer groups track offsets. Ordering is partition-local; replay and retention are explicit properties. Details below describe common concepts, not exact live vendor implementation guarantees. The system should make ownership explicit: which component is authoritative, which data is derived, and which work can be retried. Separate the synchronous user-visible path from asynchronous enrichment or repair. Define a measurable service objective for latency, correctness, and recovery rather than sizing only for average throughput.

## Bottlenecks and operating limits

Partition skew, oversized records, slow consumers, under-replicated partitions, and disk retention can dominate. Rebalances pause consumption; too many partitions increase metadata and recovery overhead. Track p95/p99 latency, queue age, saturation, skew by key/tenant/region, and recovery backlog. Capacity headroom should include failover load, background repair, and deploy-time overlap.

## Failure handling and recovery

Use replication across failure domains, producer idempotency where supported, bounded retries, consumer offset commits after durable processing, and replayable idempotent handlers. Repair failed replicas from healthy copies and protect retention headroom. Test this behavior with an explicit failure exercise: loss of one node or zone, delayed dependencies, malformed input, and a cold recovery path. Preserve enough logs or snapshots to rebuild derived state and confirm restoration with checksums or business-level reconciliation.

## Consistency and availability trade-offs

Acknowledgement and replication settings control durability/latency; consumer processing is often at-least-once unless output and offsets are transactional together. Ordering only holds within a partition key. State the guarantee at the operation boundary: what is acknowledged, what can be stale, and what happens during a partition. Favor bounded degradation over unbounded retries.

## Key alternatives

Kafka-compatible managed log; RabbitMQ for routing/task queues; cloud queue for low-ops work dispatch; database outbox plus CDC for reliable publication. Compare alternatives against the same workload, SLO, failure model, staffing, and migration cost. A simpler single-region or single-database design is often preferable until measured constraints justify distribution.

## Design checklist

- Identify the source of truth, request/ordering key, and idempotency boundary.
- Estimate average and peak load with units; account for replication, indexes, retries, and skew.
- Set timeouts, retry limits, overload behavior, and recovery objectives.
- Validate observability, backups, restore procedures, and safe schema/configuration rollout.
