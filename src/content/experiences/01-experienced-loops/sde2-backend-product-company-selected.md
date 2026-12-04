---
title: SDE 2 Backend Product Company — Selected Loop Template
order: 1
---

# SDE 2 Backend Product Company — Selected Loop Template

> **Illustrative/composite template only.** This is not a real interview report, does not identify or imply an employer, and makes no first-person claims. It combines common preparation scenarios for a hypothetical experienced backend role. Actual loops differ and change; check current official role materials and recruiter guidance.

## Illustrative round map

| Round | Example focus | Evidence to practice |
|---|---|---|
| Coding | Stream or stateful problem | Constraints, invariant, correctness, complexity, tests |
| Low-level design | Rate limiting or job scheduling | Interfaces, state ownership, concurrency, extensibility |
| System design | Notifications or event processing | Requirements, scale assumptions, delivery semantics, operations |
| Project / behavioral | Ownership and technical decisions | Accurate scope, trade-offs, outcomes, learning |

This is a menu, not a promise of four rounds or a fixed sequence.

## Sample question bank

### Coding

1. Process timestamped events with duplicates and out-of-order arrival. Return a per-key rolling count. Clarify lateness, retention, and memory constraints.
2. Given a stream of jobs and dependencies, return runnable work while preventing duplicate execution. Discuss cancellation and failure.
3. Merge sorted event feeds and preserve a stable ordering for equal timestamps.

### Low-level design

Design a rate limiter supporting several policies and per-tenant limits. Define the interface, policy selection, clock behavior, storage abstraction, and atomicity. How would behavior change across multiple service instances? Compare an in-process counter with a shared store, and discuss what happens if the store is unavailable.

### System design

Design a notification service for email, push, and in-product delivery. Establish user preference and priority requirements; define ingestion, fanout, retries, idempotency, dead-letter handling, and delivery observability. State what “delivered” means and how a retry budget avoids amplifying an outage.

### Behavioral and project depth

- Describe a difficult production issue you personally helped resolve. What did you know at the time, what action did you take, and how did you verify recovery?
- Explain a design choice you later revised. What changed in the evidence or constraints?
- Describe a disagreement about reliability versus delivery speed and how the team reached a decision.

Use only true examples from your own work. If you have not handled a production incident, say so and use a project or learning example without inflating its stakes.

## Evaluation rubric

| Area | Strong signal |
|---|---|
| Coding | Correct invariant, edge-case tests, complexity tied to constraints |
| LLD | Cohesive interfaces, explicit state ownership, concurrency and failure semantics |
| HLD | Requirements before components; clear data flow, bottlenecks, observability, and trade-offs |
| Seniority | Scope and decisions are concrete; ownership is neither understated nor exaggerated |
| Communication | Clarifies ambiguity and updates the design when assumptions change |

Check for unbounded queues, retries without budgets, unspecified ordering, hidden global state, and vague consistency claims.

## Preparation plan

1. **Days 1–5:** solve coding problems involving heaps, maps, intervals, and graphs; write edge cases before implementation.
2. **Days 6–10:** practice class/API design and concurrency for shared mutable state.
3. **Days 11–15:** design two event-driven services; include capacity assumptions, retries, idempotency, and operational metrics.
4. **Days 16–20:** rehearse project explanations and truthful behavioral examples; ask a peer to probe ownership and alternatives.
5. **Final days:** run a mock loop, review errors rather than memorized answers, and verify role-specific interview details.
