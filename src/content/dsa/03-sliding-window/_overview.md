---
title: Sliding Window
order: 3
subsection: DSA
---

# Sliding Window

Sliding window maintains a contiguous range `[left, right]` and updates its state as the range moves. When each value enters and leaves at most once, the scan is linear instead of recomputing every candidate range.

## When to use this pattern

- **Fixed size:** `k` is given; add the entering element and remove the element that leaves.
- **Variable size:** seek the longest or shortest range satisfying a monotone condition.
- **Count exact K:** use `exactly(K) = atMost(K) - atMost(K - 1)`.
- **Window with extrema:** use monotonic deques for minimum/maximum queries.
- **Negative values:** ordinary sum-based shrinking may fail; use prefix sums and a monotonic deque when required.

## Folder map

### Fixed-size sliding windows
- [Maximum Average Subarray I](maximum-average-subarray-i)
- [Permutation in String](permutation-in-string)
- [Find All Anagrams in a String](find-all-anagrams-in-a-string)
- [Maximum Number of Vowels in a Substring of Given Length](maximum-number-of-vowels-in-a-substring-of-given-length)
- [Sliding Window Maximum](sliding-window-maximum)
- [Grumpy Bookstore Owner](grumpy-bookstore-owner)

### Variable-size windows
- [Longest Substring Without Repeating Characters](longest-substring-without-repeating-characters)
- [Minimum Size Subarray Sum](minimum-size-subarray-sum)
- [Fruit Into Baskets](fruit-into-baskets)
- [Max Consecutive Ones III](max-consecutive-ones-iii)
- [Longest Repeating Character Replacement](longest-repeating-character-replacement)
- [Subarray Product Less Than K](subarray-product-less-than-k)
- [Minimum Window Substring](minimum-window-substring)

### Exact-K and counting
- [Subarrays with K Different Integers](subarrays-with-k-different-integers)
- [Binary Subarrays With Sum](binary-subarrays-with-sum)
- [Count Number of Nice Subarrays](count-number-of-nice-subarrays)
- [Number of Substrings Containing All Three Characters](number-of-substrings-containing-all-three-characters)
- [Count Subarrays Where Max Element Appears at Least K Times](count-subarrays-where-max-element-appears-at-least-k-times)
- [Count Subarrays With Score Less Than K](count-subarrays-with-score-less-than-k)

### Deque and prefix-sum hybrids
- [Longest Continuous Subarray With Absolute Diff Less Than or Equal to Limit](longest-continuous-subarray-with-absolute-diff-less-than-or-equal-to-limit)
- [Shortest Subarray with Sum at Least K](shortest-subarray-with-sum-at-least-k)
- [Replace the Substring for Balanced String](replace-the-substring-for-balanced-string)
- [Maximum Sum of Two Non-Overlapping Subarrays](maximum-sum-of-two-non-overlapping-subarrays)

## Key checklist

- Verify monotonicity before shrinking a window; negative values often require a different technique.
- For longest-valid windows, shrink while invalid and update after restoring validity.
- For shortest-valid windows, update and shrink while the condition holds.
- With an `atMost` counting invariant, every valid window ending at `right` contributes `right - left + 1`.
- Use wide integers for accumulated sums, products, and subarray counts.
