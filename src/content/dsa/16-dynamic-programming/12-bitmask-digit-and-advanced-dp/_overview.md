---
title: "Bitmask, Digit, and Advanced DP"
order: 1099
subsection: "Dynamic Programming - Bitmask, Digit, and Advanced DP"
---

# Bitmask, Digit, and Advanced DP

Enrich a state with a bitmask or digit-processing flags when the history of a small set of choices must be remembered.

## Recognize the pattern

For bitmask DP, verify the number of independent elements is small enough for 2^n states. Digit DP commonly tracks position, tightness, and whether a non-leading digit has started the number.

## Included problems

- **99.** [Shortest Path Visiting All Nodes](shortest-path-visiting-all-nodes)
- **100.** [Partition to K Equal Sum Subsets](partition-to-k-equal-sum-subsets)
- **101.** [Maximum Students Taking Exam](maximum-students-taking-exam)
- **102.** [Smallest Sufficient Team](smallest-sufficient-team)
- **103.** [Numbers At Most N Given Digit Set](numbers-at-most-n-given-digit-set)
- **104.** [Count Special Integers](count-special-integers)
- **105.** [Number of Digit One](number-of-digit-one)
- **106.** [Super Egg Drop](super-egg-drop)

For each problem, identify the state and transition first, then validate the recurrence against small and boundary inputs before optimizing.
