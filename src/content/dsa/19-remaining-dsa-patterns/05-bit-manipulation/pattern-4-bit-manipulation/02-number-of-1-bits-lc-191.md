---
title: Number of 1 Bits – LeetCode 191 (Easy)
order: 3
subsection: DSA
---

# Number of 1 Bits – LeetCode 191 (Easy)

* **LeetCode Link:** [LeetCode 191 – Number of 1 Bits](https://leetcode.com/problems/number-of-1-bits/)
* **Section & Pattern:** Pattern 4 – Bit Manipulation | Kernighan's Bit-Clearing Trick
* **Difficulty:** Easy
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Apple, Microsoft, Google, Meta, Bloomberg

---

## 1. Problem Statement
Given a positive integer `n`, **return the number of set bits** in its binary representation (also known as the **Hamming weight**).

### Examples
* **Example 1:** `n = 11` (binary `1011`) $\rightarrow$ Output: **`3`**.
* **Example 2:** `n = 128` (binary `10000000`) $\rightarrow$ Output: **`1`**.
* **Example 3:** `n = 2147483645` (binary `1111111111111111111111111111101`) $\rightarrow$ Output: **`30`**.

---

## 2. Key Intuition: `n &= (n - 1)` Loops Only `popcount(n)` Times

Subtracting `1` from a non-zero integer `n` flips the **lowest set bit (`1 -> 0`)** and flips all trailing `0`s after it to `1`s, while leaving higher bits untouched. Taking `n & (n - 1)` therefore **clears exactly one `1`-bit** per iteration:
* The loop executes **exact `k` times**, where `k` is the number of `1`-bits in `n` (much faster than checking all `32` bits when `n` is sparse).

---

## 3. Detailed Step-by-Step Walkthrough

Consider `n = 11` (`1011` in binary):
1. `count = 0`, `n = 1011`: `n &= (n - 1)` $\to$ `1011 & 1010 = 1010`, `count = 1`.
2. `n = 1010`: `n &= (n - 1)` $\to$ `1010 & 1001 = 1000`, `count = 2`.
3. `n = 1000`: `n &= (n - 1)` $\to$ `1000 & 0111 = 0000`, `count = 3`.
4. `n == 0` $\to$ return **`3`**.

---

## 4. C++ Solution ($O(k)$ Time Where $k \le 32$ Is Set Bits, $O(1)$ Space)

```cpp
class Solution {
public:
    int hammingWeight(int n) {
        unsigned int x = static_cast<unsigned int>(n);
        int count = 0;
        while (x != 0U) {
            x &= (x - 1U);
            ++count;
        }
        return count;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(k)$ where $k \le 32$ is the number of set bits in n ($O(1)$ bounded by bit-width).

**Space Complexity:** $O(1)$.

## 6. Common Mistakes to Avoid

Looping while (n > 0) on signed integers when top sign bit is set: Casting to unsigned int avoids any signed-bit quirks.

## 7. Interview Follow-Ups & Q&A

**Q:** How would you count set bits across millions of numbers repeatedly?

**A:** Precompute a 256-entry lookup table byteBits[0..255] and sum byteBits[(x >> shift) & 0xFF] over each byte of x.
---
