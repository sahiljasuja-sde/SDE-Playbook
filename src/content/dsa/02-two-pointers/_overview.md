---
title: Two Pointers
order: 2
subsection: DSA
---

# Two Pointers

Two pointers exploit sorted order, boundary maxima, or speed differentials to reduce many quadratic pair searches and in-place transformations to linear scans.

## When to use this pattern

- **Opposite-direction convergence:** sorted input or a monotone boundary property lets pointer movement eliminate candidates.
- **Fast and slow pointers:** compact arrays in place, find list midpoints, or detect cycles in a linked list or functional graph.
- **Three-way partitioning:** maintain low, middle, and high regions while classifying each item once.
- **Window boundaries:** move a left boundary to maintain a condition while a right boundary scans forward.

## Folder map

### Opposite-direction convergence
- [Two Sum II - Input Array Is Sorted](two-sum-ii-input-array-is-sorted)
- [3Sum](three-sum)
- [3Sum Closest](three-sum-closest)
- [4Sum](four-sum)
- [Container With Most Water](container-with-most-water)
- [Trapping Rain Water](trapping-rain-water)
- [Valid Palindrome](valid-palindrome)

### Fast and slow pointers
- [Remove Duplicates from Sorted Array](remove-duplicates-from-sorted-array)
- [Move Zeroes](move-zeroes)
- [Linked List Cycle](linked-list-cycle)
- [Linked List Cycle II](linked-list-cycle-ii)
- [Happy Number](happy-number)
- [Find the Duplicate Number](find-the-duplicate-number)

### Partitioning and related scans
- [Sort Colors](sort-colors)
- [Partition Labels](partition-labels)
- [Minimum Window Subsequence](minimum-window-subsequence)

## Key checklist

- State assumptions such as sorted input, non-negative values, or a guaranteed cycle.
- Write the invariant that justifies moving each pointer.
- Skip duplicate values explicitly when unique tuples are required.
- Use `long long` for sums that can overflow `int`.
- Check empty input, minimal lengths, all-equal values, and boundary pointer moves.
