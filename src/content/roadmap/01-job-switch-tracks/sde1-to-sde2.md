---
title: SDE-1 to SDE-2 Job Roadmap
subsection: Career Roadmaps
order: 2
difficulty: Intermediate
tags: [SDE-2, LLD, concurrency, HLD, ownership]
---

# SDE-1 to SDE-2 Job Roadmap

**Target role:** Software Development Engineer II (mid-level ownership)  
**Typical scope:** Owning modules or services end-to-end, writing production-grade code, and excelling in DSA, LLD, and HLD interviews  
**Core focus:** Low-Level Design (LLD) and concurrency, High-Level Design (HLD) fundamentals, reliability and observability, and independent execution

## Phase 1: Master Low-Level Design and concurrency

- Move beyond basic OOP syntax to **modular class boundaries, SOLID principles, design patterns** (Strategy, State, Factory, Observer, Decorator, Command), and **UML/state machines**.
- Master **concurrency and multithreading**: race conditions, critical sections, mutexes, condition variables, semaphores, atomics/CAS, deadlocks/livelocks, thread pools, and producer-consumer.
- Practice end-to-end machine-coding problems such as Parking Lot, Cache, Rate Limiter, Pub-Sub, Elevator, Splitwise, and Booking/Order flows.

## Phase 2: Build High-Level Design fluency

- Understand **caching** (cache-aside, write-through/behind, invalidation, TTLs, stampedes), **databases** (indexing, replication, sharding, SQL vs. NoSQL, transactions/ACID vs. eventual consistency), **message queues/event streams**, **load balancers**, and **rate limiting**.
- Practice structuring 45-minute HLD interviews: clarify requirements and scale estimates → APIs and data model → high-level architecture → deep dives on bottlenecks, failure modes, and trade-offs.

## Phase 3: Production engineering and end-to-end ownership

- Own features from spec and schema design through testing, CI/CD, deployment, monitoring/alerting, and incident postmortems.
- Write **idempotent APIs**, handle timeouts/retries with backoff, and inspect logs/metrics/traces to diagnose latency and errors in production.

## Phase 4: Sharp DSA and system design interview readiness

- Maintain medium-to-hard DSA speed on graphs, DP, heaps, tries, sliding window, and intervals.
- Pair every architectural decision in LLD/HLD with concrete **trade-offs**.
