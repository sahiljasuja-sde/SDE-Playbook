---
title: "API Gateway and Reverse Proxy"
order: 3
---

# API Gateway and Reverse Proxy

A reverse proxy fronts one or more services; an API gateway additionally commonly centralizes API-specific authentication, quotas, protocol adaptation, and request shaping. Keep business behavior in services and avoid turning the edge into a distributed monolith.

## Architecture

```mermaid
flowchart LR
  C[Client] --> G[Gateway or reverse proxy]
  G --> I[Identity and policy]
  G --> U[User service]
  G --> O[Orders service]
  U --> D[(User store)]
  O --> Q[(Queue)]
```

## Example capacity estimate

Assume 5,000 requests/s peak, 8 KiB average request plus response, and 2× retries on a 1% transient-failure slice. Gateway payload is about 78 MiB/s; measure TLS, policy, and serialization CPU separately.

## Design details

A reverse proxy fronts one or more services; an API gateway additionally commonly centralizes API-specific authentication, quotas, protocol adaptation, and request shaping. Keep business behavior in services and avoid turning the edge into a distributed monolith. The system should make ownership explicit: which component is authoritative, which data is derived, and which work can be retried. Separate the synchronous user-visible path from asynchronous enrichment or repair. Define a measurable service objective for latency, correctness, and recovery rather than sizing only for average throughput.

## Bottlenecks and operating limits

Centralized policy can become a latency, availability, and deployment bottleneck. Large fan-out requests amplify tail latency; body buffering and oversized headers consume memory. Track p95/p99 latency, queue age, saturation, skew by key/tenant/region, and recovery backlog. Capacity headroom should include failover load, background repair, and deploy-time overlap.

## Failure handling and recovery

Run multiple stateless gateway replicas across zones, enforce timeouts and request-size limits, use retry budgets, and maintain a safe degraded mode. Configuration rollout should be staged and last-known-good state retained. Test this behavior with an explicit failure exercise: loss of one node or zone, delayed dependencies, malformed input, and a cold recovery path. Preserve enough logs or snapshots to rebuild derived state and confirm restoration with checksums or business-level reconciliation.

## Consistency and availability trade-offs

Gateway authentication and routing decisions need consistent policy, but caches and quotas may be distributed and approximate. A gateway outage can make healthy services unreachable; minimize the shared failure domain. State the guarantee at the operation boundary: what is acknowledged, what can be stale, and what happens during a partition. Favor bounded degradation over unbounded retries.

## Key alternatives

Thin reverse proxy plus service-owned policy; BFF per client; service mesh for internal traffic; direct service APIs for private trusted workloads. Compare alternatives against the same workload, SLO, failure model, staffing, and migration cost. A simpler single-region or single-database design is often preferable until measured constraints justify distribution.

## Design checklist

- Identify the source of truth, request/ordering key, and idempotency boundary.
- Estimate average and peak load with units; account for replication, indexes, retries, and skew.
- Set timeouts, retry limits, overload behavior, and recovery objectives.
- Validate observability, backups, restore procedures, and safe schema/configuration rollout.
