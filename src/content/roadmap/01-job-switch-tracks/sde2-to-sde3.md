---
title: SDE-2 to SDE-3 Roadmap
subsection: Career Roadmaps
order: 3
difficulty: Advanced
tags: [SDE-3, distributed systems, architecture, technical leadership]
---

# SDE-2 to SDE-3 Roadmap

**Target role:** Senior Software Engineer / SDE-3  
**Typical scope:** Architecting multi-service systems, driving cross-team technical decisions, mentoring engineers, and balancing technical excellence with business/product impact  
**Core focus:** Distributed systems depth, system architecture and trade-offs, reliability/cost optimization, and technical leadership

## Phase 1: Deep distributed systems and architecture mastery

- Go deep on **distributed consensus** (Raft/Paxos, quorums, leader election), **replication and consistency models** (strong vs. eventual, read-your-own-writes, fencing tokens, distributed locks/leases), **gossip**, **circuit breakers**, **disaster recovery (RPO/RTO)**, and **distributed tracing**.
- Design multi-service architectures using **event-driven patterns**, **outbox/sagas**, **CQRS**, and clear bounded contexts without over-fragmenting into premature microservices.

## Phase 2: Performance, scalability, and cost engineering

- Diagnose tail latency (`p95`/`p99`), hot keys/shards, connection exhaustion, thread-pool contention, and backpressure under load.
- Make pragmatic **cost vs. latency vs. reliability** trade-offs—knowing when a modular monolith or vertical scaling plus smart caching beats a complex distributed setup.

## Phase 3: Technical leadership, mentorship, and influence

- Write crisp **RFCs/design docs** that lay out problem statements, options considered, explicit trade-offs, rollout/rollback plans, and success metrics.
- Mentor SDE-1/SDE-2 engineers and interns through thoughtful code reviews, clear problem scoping, and pairing on tricky debugging or design challenges.

## Phase 4: Senior-level system design and behavioral execution

- Lead ambiguous HLD interviews end-to-end: proactively drive deep dives into **data partitioning, consistency, failure recovery, observability, security, and evolution/migration**.
- Prepare concrete stories showing ambiguous problem-solving, driving consensus across stakeholders, and recovering from production issues.
