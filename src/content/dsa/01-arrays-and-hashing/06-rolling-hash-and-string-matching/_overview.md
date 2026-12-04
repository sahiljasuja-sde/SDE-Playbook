---
title: Rolling Hash and String Matching
order: 0
subsection: Rolling Hash and String Matching
---

# Rolling Hash and String Matching

Rolling hashes encode substrings so candidate matches can be compared quickly as a window advances. Hash equality is probabilistic unless verified against the original data; polynomial-base and modulus choices, overflow, and reverse iteration matter.

## Problems in this subsection

- [Find the Index of the First Occurrence in a String](./find-the-index-of-the-first-occurrence-in-a-string)
- [Repeated Substring Pattern](./repeated-substring-pattern)
- [Longest Duplicate Substring](./longest-duplicate-substring)
- [Distinct Echo Substrings](./distinct-echo-substrings)
- [Shortest Palindrome](./shortest-palindrome)
- [Maximum Length of Repeated Subarray](./maximum-length-of-repeated-subarray)
- [Find Substring with Given Hash Value](./find-substring-with-given-hash-value)

## Choosing the right approach

Rolling hashes encode substrings so candidate matches can be compared quickly as a window advances. Hash equality is probabilistic unless verified against the original data; polynomial-base and modulus choices, overflow, and reverse iteration matter.

For each problem, record the invariant, the state stored in the container, and why that state is sufficient. Include duplicate and boundary cases, and distinguish average hash-table costs from worst-case guarantees.
