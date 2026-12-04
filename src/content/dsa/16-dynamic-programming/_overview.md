---
title: Dynamic Programming
order: 16
subsection: Dynamic Programming
---

# Dynamic Programming

Define a state that captures the remaining decision, derive a recurrence, and evaluate states in dependency order. This library groups the supplied problems into a universal framework and 12 reusable DP patterns.

## When to use this pattern

Use DP when subproblems overlap and an optimal solution can be assembled from smaller states. Define what each state means before writing the recurrence, establish base cases, then choose memoization or a bottom-up order that satisfies every dependency.

## Pattern map

- [Foundations: The Universal DP Framework](./00-core-framework/_overview)
- [Fibonacci and 1D Sequences](./01-fibonacci-and-1d-sequences/_overview)
- [Kadane and Subarray Optimization](./02-kadane-and-subarray-optimization/_overview)
- [Grid and Matrix DP](./03-grid-and-matrix-dp/_overview)
- [0/1 Knapsack and Subset Sum](./04-0-1-knapsack-and-subset-sum/_overview)
- [Unbounded Knapsack](./05-unbounded-knapsack/_overview)
- [Longest Increasing Subsequence](./06-longest-increasing-subsequence/_overview)
- [Two Sequences and LCS](./07-two-sequence-and-lcs/_overview)
- [Palindromic and String Partitioning](./08-palindromic-and-string-partitioning/_overview)
- [Interval and Matrix Chain DP](./09-interval-and-matrix-chain-dp/_overview)
- [State Machine DP](./10-state-machine-dp/_overview)
- [Trees and DAG DP](./11-trees-and-dag-dp/_overview)
- [Bitmask, Digit, and Advanced DP](./12-bitmask-digit-and-advanced-dp/_overview)

## Top 160 subset

The curated 20-question DSA Top 160 selection is available in the [Top 160 Dynamic Programming module](/dsa/00-top-160/10-dynamic-programming/_overview).

## Key checklist

- State the subproblem in one sentence, including its indices and constraints.
- Derive transitions from valid prior states; prove their completeness.
- Initialize unreachable states distinctly from valid zero-valued states.
- Check empty input, minimum dimensions, and integer overflow.
- Analyze table memory and any space optimization separately from time.
