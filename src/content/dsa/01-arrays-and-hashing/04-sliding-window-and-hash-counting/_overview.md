---
title: Sliding Window and Hash Counting
order: 0
subsection: Sliding Window and Hash Counting
---

# Sliding Window and Hash Counting

Maintain counts for the active contiguous window and move its boundaries while preserving a stated validity condition. Expand to include candidates, then shrink only when the problem guarantees that doing so cannot skip an optimal answer.

## Problems in this subsection

- [Find All Anagrams in a String](./find-all-anagrams-in-a-string)
- [Longest Substring Without Repeating Characters](./longest-substring-without-repeating-characters)
- [Minimum Window Substring](./minimum-window-substring)
- [Substring with Concatenation of All Words](./substring-with-concatenation-of-all-words)
- [Longest Substring with At Most K Distinct Characters](./longest-substring-with-at-most-k-distinct-characters)
- [Fruit Into Baskets](./fruit-into-baskets)
- [Max Consecutive Ones III](./max-consecutive-ones-iii)
- [Permutation in String](./permutation-in-string)
- [Minimum Size Subarray Sum](./minimum-size-subarray-sum)

## Choosing the right approach

Maintain counts for the active contiguous window and move its boundaries while preserving a stated validity condition. Expand to include candidates, then shrink only when the problem guarantees that doing so cannot skip an optimal answer.

For each problem, record the invariant, the state stored in the container, and why that state is sufficient. Include duplicate and boundary cases, and distinguish average hash-table costs from worst-case guarantees.
