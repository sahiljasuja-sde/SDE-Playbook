---
title: "Kadane and Subarray Optimization"
order: 1009
subsection: "Dynamic Programming - Kadane and Subarray Optimization"
---

# Kadane and Subarray Optimization

Track the best subarray or subsequence value while scanning, or transform a pairwise expression into independent prefix and suffix terms.

## Recognize the pattern

Separate “best answer ending here” from “best answer seen so far.” For exact-count or bounded-length variants, maintain the required prefix statistics instead of assuming ordinary Kadane is sufficient.

## Included problems

- **9.** [Maximum Subarray](maximum-subarray)
- **10.** [Maximum Product Subarray](maximum-product-subarray)
- **11.** [Maximum Sum Circular Subarray](maximum-sum-circular-subarray)
- **12.** [Wiggle Subsequence](wiggle-subsequence)
- **13.** [Longest Turbulent Subarray](longest-turbulent-subarray)
- **14.** [Subarray Sum With One Deletion](subarray-sum-with-one-deletion)
- **15.** [K-Concatenation Maximum Sum](k-concatenation-maximum-sum)
- **16.** [Best Sightseeing Pair](best-sightseeing-pair)

For each problem, identify the state and transition first, then validate the recurrence against small and boundary inputs before optimizing.
