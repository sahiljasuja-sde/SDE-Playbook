---
title: "0/1 Knapsack and Subset Sum"
order: 1027
subsection: "Dynamic Programming - 0/1 Knapsack and Subset Sum"
---

# 0/1 Knapsack and Subset Sum

Each input item may be selected at most once. Common states combine a processed-item boundary with capacity, sum, or a compact reachability representation.

## Recognize the pattern

In a one-dimensional capacity table, iterate capacities downward so the current item cannot be reused in the same iteration. Distinguish reachability from counts or best values, especially at zero capacity.

## Included problems

- **0/1 Knapsack** — [0/1 Knapsack](zero-one-knapsack)
- **27.** [Partition Equal Subset Sum](partition-equal-subset-sum)
- **28.** [Target Sum](target-sum)
- **29.** [Last Stone Weight II](last-stone-weight-ii)
- **30.** [Ones and Zeroes](ones-and-zeroes)
- **31.** [Profitable Schemes](profitable-schemes)
- **32.** [Tallest Billboard](tallest-billboard)
- **33.** [Partition to K Equal Sum Subsets](partition-to-k-equal-sum-subsets)
- **34.** [Best Team With No Conflicts](best-team-with-no-conflicts)
- **35.** [Shopping Offers](shopping-offers)
- **36.** [Split Array With Same Average](split-array-with-same-average)

For each problem, identify the state and transition first, then validate the recurrence against small and boundary inputs before optimizing.
