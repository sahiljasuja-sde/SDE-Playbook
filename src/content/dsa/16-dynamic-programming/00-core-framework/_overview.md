---
title: "Foundations: The Universal DP Framework"
order: 1000
subsection: "Dynamic Programming - Foundations: The Universal DP Framework"
---

# Foundations: The Universal DP Framework

Build a dynamic-programming solution in a repeatable sequence: define the state, derive transitions, set base cases, select an evaluation order, and prove that the final state answers the question.

## Recognize the pattern

The state must contain exactly the information needed to make future decisions. Memoization evaluates only reachable states; tabulation evaluates states in a dependency-safe order. Reduce memory only after identifying which previous states each transition reads.

## Included problems

- [The 5-Step Universal DP Framework](universal-dp-framework)

For each problem, identify the state and transition first, then validate the recurrence against small and boundary inputs before optimizing.
