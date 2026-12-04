---
title: "Palindromic and String Partitioning"
order: 1066
subsection: "Dynamic Programming - Palindromic and String Partitioning"
---

# Palindromic and String Partitioning

Use interval states, palindrome predicates, or prefix partition states to reason about substrings and valid cuts.

## Recognize the pattern

Choose an iteration order that makes shorter intervals available first. For partitioning, define whether dp[i] describes a prefix, a suffix, or a minimum number of cuts and keep indices consistent.

## Included problems

- **66.** [Longest Palindromic Subsequence](longest-palindromic-subsequence)
- **67.** [Longest Palindromic Substring](longest-palindromic-substring)
- **68.** [Palindromic Substrings](palindromic-substrings)
- **69.** [Palindrome Partitioning](palindrome-partitioning)
- **70.** [Palindrome Partitioning II](palindrome-partitioning-ii)
- **71.** [Palindrome Partitioning III](palindrome-partitioning-iii)
- **72.** [Palindrome Partitioning IV](palindrome-partitioning-iv)
- **73.** [Count Different Palindromic Subsequences](count-different-palindromic-subsequences)
- **74.** [Maximum Number of Non-Overlapping Palindrome Substrings](maximum-number-of-non-overlapping-palindrome-substrings)

For each problem, identify the state and transition first, then validate the recurrence against small and boundary inputs before optimizing.
