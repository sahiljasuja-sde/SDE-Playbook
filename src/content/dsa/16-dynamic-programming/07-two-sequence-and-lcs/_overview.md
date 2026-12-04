---
title: "Two Sequences and Longest Common Subsequence"
order: 16
subsection: "Dynamic Programming - Two Sequences and Longest Common Subsequence"
---

# Two Sequences and Longest Common Subsequence

Use a two-index state to represent prefixes of two strings or sequences, then transition on matching or differing elements.

## Recognize the pattern

Write down what dp[i][j] means for prefix lengths before deriving the recurrence. Edit-distance variants usually add operation costs; LCS-style variants choose whether to match or skip.

## Included problems

- **56.** [Longest Common Subsequence](longest-common-subsequence)
- **57.** [Uncrossed Lines](uncrossed-lines)
- **58.** [Edit Distance](edit-distance)
- **59.** [Minimum ASCII Delete Sum for Two Strings](minimum-ascii-delete-sum-for-two-strings)
- **60.** [Delete Operation for Two Strings](delete-operation-for-two-strings)
- **61.** [Distinct Subsequences](distinct-subsequences)
- **62.** [Shortest Common Supersequence](shortest-common-supersequence)
- **63.** [Minimum Insertion Steps to Make a String Palindrome](minimum-insertion-steps-to-make-a-string-palindrome)
- **64.** [Interleaving String](interleaving-string)
- **65.** [Max Dot Product of Two Subsequences](max-dot-product-of-two-subsequences)

For each problem, identify the state and transition first, then validate the recurrence against small and boundary inputs before optimizing.
