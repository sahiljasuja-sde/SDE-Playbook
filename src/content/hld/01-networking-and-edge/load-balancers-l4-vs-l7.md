---
title: "Load Balancers: Layer 4 vs. Layer 7"
order: 2
---

# Load Balancers: Layer 4 vs. Layer 7

Layer 4 balances TCP/UDP connections using transport metadata; Layer 7 terminates application protocols and can route by host, path, headers, or identity. Health, draining, and connection lifecycle are as important as the selection algorithm.

## Architecture

```mermaid
flowchart LR
  C[Clients] --> L4[L4 VIP]
  L4 -->|connection hash| P[Proxy or service pool]
  C --> L7[L7 ingress]
  L7 -->|host and path rules| A[API pool]
  L7 --> B[Web pool]
```

## Example capacity estimate

Assume 100,000 concurrent clients, each averaging one request every 10 s: about 10,000 requests/s. At 2 KiB/request and 4 KiB/response, payload is roughly 60 MiB/s before TLS and protocol overhead. Budget connections per instance, not only request rate.

## Design details

Layer 4 balances TCP/UDP connections using transport metadata; Layer 7 terminates application protocols and can route by host, path, headers, or identity. Health, draining, and connection lifecycle are as important as the selection algorithm. The system should make ownership explicit: which component is authoritative, which data is derived, and which work can be retried. Separate the synchronous user-visible path from asynchronous enrichment or repair. Define a measurable service objective for latency, correctness, and recovery rather than sizing only for average throughput.

## Bottlenecks and operating limits

TLS handshakes, long-lived connections, uneven consistent-hash keys, and slow health checks can overload a subset of targets. L7 parsing and logging add CPU and latency. Track p95/p99 latency, queue age, saturation, skew by key/tenant/region, and recovery backlog. Capacity headroom should include failover load, background repair, and deploy-time overlap.

## Failure handling and recovery

Use connection draining before deploys, readiness checks distinct from liveness, bounded retries, and zone-aware pools. A failed pool should shed load or return controlled errors rather than retrying across every tier. Test this behavior with an explicit failure exercise: loss of one node or zone, delayed dependencies, malformed input, and a cold recovery path. Preserve enough logs or snapshots to rebuild derived state and confirm restoration with checksums or business-level reconciliation.

## Consistency and availability trade-offs

A balancer is usually not a consistency layer. Sticky sessions improve locality but reduce failover flexibility; stateless backends allow broader availability. Health data is delayed and can cause flapping. State the guarantee at the operation boundary: what is acknowledged, what can be stale, and what happens during a partition. Favor bounded degradation over unbounded retries.

## Key alternatives

L4 for high-throughput opaque traffic; L7 ingress for HTTP policy; service mesh for east-west identity/telemetry; client-side balancing for tightly controlled RPC fleets. Compare alternatives against the same workload, SLO, failure model, staffing, and migration cost. A simpler single-region or single-database design is often preferable until measured constraints justify distribution.

## Design checklist

- Identify the source of truth, request/ordering key, and idempotency boundary.
- Estimate average and peak load with units; account for replication, indexes, retries, and skew.
- Set timeouts, retry limits, overload behavior, and recovery objectives.
- Validate observability, backups, restore procedures, and safe schema/configuration rollout.
