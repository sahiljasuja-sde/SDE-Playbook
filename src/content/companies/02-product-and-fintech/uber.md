---
title: Uber Interview Preparation and Question Bank
order: 1
---

# Uber Interview Preparation and Question Bank

This is a study guide, not a report of a specific interview. Round descriptions and themes are **publicly discussed, typical examples only**; loops vary by role, level, organization, location, and time. **Verify current details with official Uber Careers materials and recruiter guidance.** The prompts below are original practice prompts, not actual or guaranteed questions.

## Typical loop map

| Stage (illustrative) | Possible focus |
|---|---|
| Recruiter / role discussion | Experience, team fit, and logistics |
| Technical screen | Coding, decomposition, and communication |
| Interview loop | Coding, design or domain discussion, and behavioral evidence |
| Decision / matching | Overall role alignment and level expectations |

The precise mix and number of rounds are not fixed.

## Competencies and question bank

Prepare maps, graphs, intervals, heaps, stream processing, concurrency-aware reasoning, and robust tests. Product and infrastructure discussions may explore changing data, latency-sensitive APIs, partitioning, consistency, retries, idempotency, and observability. Clarify constraints before assuming production details.

1. **Candidate matching:** Given drivers and requests with coordinates, select candidate matches under a distance threshold. Clarify ranking, tie-breaking, and update frequency.
2. **Rolling aggregation:** Maintain counts over a time window for incoming events. Address duplicates, late arrivals, and bounded state.
3. **Location service design:** Accept frequent location updates and serve a recent view. Discuss freshness, privacy, ordering, hot partitions, and retention.
4. **Latency investigation:** p99 latency rises while average latency is stable. Which metrics, traces, and breakdowns help isolate the cause?
5. **Behavioral:** Describe a product or reliability trade-off you helped evaluate. What user impact did you consider, and what evidence informed the decision?

## Evaluation rubric

Look for explicit user and system constraints, a correct baseline, realistic scaling assumptions, failure handling, boundary tests, and measurable operational signals. Strong design distinguishes the needs of writers and readers, handles stale or duplicate events deliberately, and explains trade-offs among freshness, cost, and latency. Behavioral responses should describe only genuine experience and personal contribution.

## Four-week preparation plan

1. Refresh coding patterns and practice verbal reasoning with edge cases.
2. Review caching, queues, partitioning, idempotency, and latency/error metrics.
3. Complete two timed mocks and one design exercise focused on live or changing data.
4. Practice concise, truthful impact stories and verify current role-specific details.
