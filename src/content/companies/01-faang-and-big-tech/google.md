---
title: Google Interview Preparation and Question Bank
order: 1
---

# Google Interview Preparation and Question Bank

This is a study guide, not an account of a specific candidate's interview. Round maps and themes are **publicly discussed, typical examples only**; actual loops vary by role, level, team, location, and hiring cycle. **Verify the current format, role expectations, permitted tools, and interview details using official Google Careers materials and recruiter guidance.** The practice prompts below are original and are not leaked or guaranteed questions.

## Typical loop map

| Stage (illustrative) | Typical focus |
|---|---|
| Recruiter / hiring screen | Role fit, scope, logistics, and experience |
| Technical screen(s) | Coding and structured problem solving |
| Onsite / virtual loop | Several technical conversations; design, role-specific, or behavioral topics may be included |
| Hiring review / team matching | Combined evidence and role alignment |

This is not a fixed sequence or round count.

## Competencies and practice prompts

Interview preparation should cover algorithmic reasoning (graphs, trees, intervals, strings, heaps, and dynamic programming), implementation quality, complexity analysis, communication, and design depth appropriate to the target role. Practice explaining a simple correct approach before optimizing, stating invariants, testing boundary cases, and responding constructively to hints.

1. **Dependency scheduling:** Given tasks and prerequisite pairs, return a valid execution order or report a cycle. Explain complexity and how to produce a useful cycle witness.
2. **Windowed event counts:** Report distinct users in each trailing time window. Clarify event ordering, late arrivals, and memory bounds.
3. **Interval coverage:** Find the earliest gap of a requested duration in a set of bookings. Define endpoint semantics and test touching intervals.
4. **Dynamic programming:** Given tasks with values and non-overlapping intervals, maximize total value. State the recurrence and why sorting supports predecessor lookup.
5. **Design:** Design a user-preferences service. Clarify APIs, read/write patterns, privacy, consistency, availability, and caching.
6. **Behavioral:** Describe a time new evidence changed your approach. State your actual contribution, outcome, and learning.

## Evaluation rubric

| Dimension | Strong evidence |
|---|---|
| Framing | Restates the goal, asks about constraints, and provides examples |
| Reasoning | Gives a sound baseline, justifies improvement, and recognizes alternatives |
| Correctness | Maintains clear invariants; tests empty, duplicate, and boundary inputs |
| Complexity | Gives time and space costs tied to input limits |
| Communication | Narrates decisions, listens, and incorporates feedback |
| Design / behavior | Makes trade-offs explicit and supports claims with truthful evidence |

If a bug appears, reproduce it with a targeted case, locate the violated invariant, and repair the cause.

## Four-week preparation plan

1. Baseline arrays, maps, strings, trees, and graphs; log recurring mistakes.
2. Practice intervals, heaps, recursion, and dynamic programming; explain correctness aloud.
3. Complete two mock coding rounds and, if role-relevant, a design mock.
4. Revisit missed problems, prepare genuine collaboration/project examples, and verify current official guidance.
