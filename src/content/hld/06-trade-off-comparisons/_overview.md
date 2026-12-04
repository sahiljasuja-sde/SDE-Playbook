---
title: "Trade-off Comparisons"
order: 0
---

# Trade-off Comparisons

This section develops high-level design decisions from requirements through operating trade-offs. Use the capacity examples as worked estimates, not service guarantees: replace assumptions with measured workload shape, failure-domain layout, and recovery objectives.

## Guides

- [Database Comparison Matrix](databases-comparison-matrix.md) — Select a database from query shape, transaction scope, consistency, write pattern, operational capability, and recovery objective—not a generic “fastest” ranking.
- [Kafka vs. RabbitMQ vs. SQS](kafka-vs-rabbitmq-vs-sqs.md) — Compare a retained partitioned log, a brokered work/routing queue, and a managed queue by replay horizon, ordering scope, routing, throughput shape, operations, and consumer scaling.
- [REST vs. gRPC vs. GraphQL vs. WebSockets](rest-vs-grpc-vs-graphql-vs-websockets.md) — Choose API protocol by interaction shape and client ecosystem.

## Architecture flow

```mermaid
flowchart LR
  R[Requirements and workload] --> D{Data and consistency needs}
  D --> DB[Database selection]
  R --> M[Messaging and replay needs]
  M --> Q[Queue or log selection]
  R --> A[Client interaction shape]
  A --> P[API protocol selection]
  DB --> O[Measured design and operations]
  Q --> O
  P --> O
```

## Capacity and operations

**Example estimate:** Assume 10,000 API requests/s at 4 KiB combined payload: about 39 MiB/s at the application boundary. Messaging adds separate replication, retention, and retry traffic; do not treat these as the same capacity pool.

**Bottlenecks:** A mismatched access pattern, hot partition, unbounded query, or retry policy can dominate regardless of product category.

**Failure handling:** Compare options using the same peak, recovery, and failure assumptions. Bound retries, preserve idempotency, and verify backups or replay paths before choosing a system; validate current vendor limits for the selected configuration.

## How to use this section

Start with access patterns and correctness requirements, estimate steady and peak load, identify the first shared bottleneck, and define recovery behavior before choosing a product. For every design, validate tail latency, capacity headroom, failure-domain independence, and restore procedures. The diagrams show logical boundaries; actual managed services and vendor internals vary by configuration and release.
