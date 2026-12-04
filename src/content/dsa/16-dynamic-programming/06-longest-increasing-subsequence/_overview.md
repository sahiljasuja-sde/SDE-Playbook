---
title: "Longest Increasing Subsequence"
order: 16
subsection: "Dynamic Programming - Longest Increasing Subsequence"
---

# Longest Increasing Subsequence

Maintain increasing subsequence information over positions or values, with binary-search tails for the classic O(n log n) length problem.

## Recognize the pattern

The tails array stores the smallest possible tail for each length, not necessarily an actual subsequence. Use lower_bound for strict increase and upper_bound for non-decreasing variants.

## Included problems

- **46.** [Longest Increasing Subsequence](longest-increasing-subsequence)
- **47.** [Number of Longest Increasing Subsequence](number-of-longest-increasing-subsequence)
- **48.** [Maximum Length of Pair Chain](maximum-length-of-pair-chain)
- **49.** [Russian Doll Envelopes](russian-doll-envelopes)
- **50.** [Longest Arithmetic Subsequence of Given Difference](longest-arithmetic-subsequence-of-given-difference)
- **51.** [Longest Arithmetic Subsequence](longest-arithmetic-subsequence)
- **52.** [Find the Longest Valid Obstacle Course at Each Position](find-the-longest-valid-obstacle-course-at-each-position)
- **53.** [Minimum Number of Removals to Make Mountain Array](minimum-number-of-removals-to-make-mountain-array)
- **54.** [Make Array Strictly Increasing](make-array-strictly-increasing)
- **55.** [Maximum Height by Stacking Cuboids](maximum-height-by-stacking-cuboids)

For each problem, identify the state and transition first, then validate the recurrence against small and boundary inputs before optimizing.
