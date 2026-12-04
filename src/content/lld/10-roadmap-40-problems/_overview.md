---
title: "40-Question LLD Roadmap"
order: 2000
subsection: "LLD - 40-Question Roadmap"
---

# 43-Question LLD Roadmap

A categorized practice library spanning core domain models, platform services, data structures, commerce, concurrency, and games. Each question includes requirements, design trade-offs, and a Modern C++ implementation or implementation outline.

## How to practice

Clarify scope and invariants before drawing classes. Identify ownership and lifecycle, define state transitions and failure behavior, then implement the smallest coherent API. Finish by discussing complexity, concurrency, tests, and likely extensions.

## Categories

- [**Core Domain Systems**](/lld/10-roadmap-40-problems/01-core-domain-systems/_overview) — Q01–Q06 (6 questions)
- [**Messaging, Payments, and Observability**](/lld/10-roadmap-40-problems/02-messaging-payments-and-observability/_overview) — Q08–Q10, Q31–Q32 (5 questions)
- [**Business Rules and File Systems**](/lld/10-roadmap-40-problems/03-business-rules-and-file-systems/_overview) — Q11–Q12 (2 questions)
- [**Data Structures and Storage**](/lld/10-roadmap-40-problems/04-data-structures-and-storage/_overview) — Q13–Q18 (6 questions)
- [**Booking and Commerce**](/lld/10-roadmap-40-problems/05-booking-and-commerce/_overview) — Q19–Q25, Q42–Q43 (9 questions)
- [**Infrastructure and Concurrency**](/lld/10-roadmap-40-problems/06-infrastructure-and-concurrency/_overview) — Q26–Q30 (5 questions)
- [**Web and Platform Services**](/lld/10-roadmap-40-problems/07-web-and-platform-services/_overview) — Q36–Q39, Q41 (5 questions)
- [**Games and Advanced Domain Models**](/lld/10-roadmap-40-problems/08-games-and-advanced-domain-models/_overview) — Q07, Q33–Q35, Q40 (5 questions)

For curated books, courses, repositories, and practice links, see [LLD Resources](/lld/11-resources/_overview).

## Design review checklist

- Are requirements and invariants explicit, including invalid transitions?
- Does each class have a clear responsibility and ownership/lifetime contract?
- Are interfaces testable and extension points justified by real variation?
- Are concurrency, resource failures, and retry/idempotency behavior addressed where relevant?
- Are complexity, edge cases, and focused tests stated?
