---
title: Binary Search
order: 5
subsection: DSA
---

# Binary Search

Search either a sorted value range or an answer range; keep a precise invariant and avoid mid overflow.

## When to use this pattern

Use it when the input or state satisfies the named invariant: not as a catch-all, but when a pass, pointer pair, stack, search, heap, graph traversal, recurrence, or greedy choice reduces the remaining decision. For implementation, start with the smallest correct state and prove why a local choice is safe.

## Folder map

- [Binary Search](binary-search)
- [Search Insert Position](search-insert-position)
- [Find First and Last Position of Element in Sorted Array](find-first-and-last-position-of-element-in-sorted-array)
- [First Bad Version](first-bad-version)
- [Guess Number Higher or Lower](guess-number-higher-or-lower)
- [Median of Two Sorted Arrays](median-of-two-sorted-arrays)
- [Arranging Coins](arranging-coins)
- [Search in Rotated Sorted Array](search-in-rotated-sorted-array)
- [Search in Rotated Sorted Array II](search-in-rotated-sorted-array-ii)
- [Find Minimum in Rotated Sorted Array](find-minimum-in-rotated-sorted-array)
- [Find Minimum in Rotated Sorted Array II](find-minimum-in-rotated-sorted-array-ii)
- [Search in a Sorted Array of Unknown Size](search-in-a-sorted-array-of-unknown-size)
- [Find K Closest Elements](find-k-closest-elements)
- [Single Element in a Sorted Array](single-element-in-a-sorted-array)
- [Peak Index in a Mountain Array](peak-index-in-a-mountain-array)
- [Koko Eating Bananas](koko-eating-bananas)
- [Capacity To Ship Packages Within D Days](capacity-to-ship-packages-within-d-days)
- [Split Array Largest Sum](split-array-largest-sum)
- [Minimum Number of Days to Make m Bouquets](minimum-number-of-days-to-make-m-bouquets)
- [Find the Smallest Divisor Given a Threshold](find-the-smallest-divisor-given-a-threshold)
- [Magnetic Force Between Two Balls](magnetic-force-between-two-balls)
- [Minimum Speed to Arrive on Time](minimum-speed-to-arrive-on-time)
- [Maximum Running Time of N Computers](maximum-running-time-of-n-computers)
- [Minimized Maximum of Products Distributed to Any Store](minimized-maximum-of-products-distributed-to-any-store)
- [House Robber IV](house-robber-iv)
- [Find Peak Element](find-peak-element)
- [Find a Peak Element II](find-a-peak-element-ii)
- [Find in Mountain Array](find-in-mountain-array)
- [Valid Mountain Array](valid-mountain-array)
- [Find the Distance Value Between Two Arrays](find-the-distance-value-between-two-arrays)

## Key checklist

- State assumptions and bounds before optimizing.
- Identify invariant, not just loop syntax.
- Include empty, duplicate, boundary, and overflow cases.
- Record time and auxiliary space separately from output storage.
