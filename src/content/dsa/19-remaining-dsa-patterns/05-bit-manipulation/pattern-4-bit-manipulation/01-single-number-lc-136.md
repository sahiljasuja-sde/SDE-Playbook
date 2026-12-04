---
title: Single Number – LeetCode 136 (Easy)
order: 2
subsection: DSA
---

# Single Number – LeetCode 136 (Easy)

* **LeetCode Link:** [LeetCode 136 – Single Number](https://leetcode.com/problems/single-number/)
* **Section & Pattern:** Pattern 4 – Bit Manipulation | XOR Parity Cancellation
* **Difficulty:** Easy
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Meta, Microsoft, Google, Apple, Bloomberg, Adobe

---

## 1. Problem Statement
Given a **non-empty** array of integers `nums`, every element appears **twice** except for **one** element which appears only once.

**Find that single one.**

You must implement a solution with **linear runtime complexity ($O(N)$)** and use **only constant extra space ($O(1)$)**.

### Examples
* **Example 1:** `nums = [2, 2, 1]` $\rightarrow$ Output: **`1`**.
* **Example 2:** `nums = [4, 1, 2, 1, 2]` $\rightarrow$ Output: **`4`**.
* **Example 3:** `nums = [1]` $\rightarrow$ Output: **`1`**.

---

## 2. Key Intuition: XOR All Elements Together

Bitwise XOR (`^`) satisfies:
1. $x \oplus x = 0$ (any number XORed with itself cancels to zero).
2. $x \oplus 0 = x$ (XORing with zero leaves `x` unchanged).
3. Commutativity and associativity: order of XORing does not matter.

Therefore, XORing every element in `nums` cancels every duplicate pair to `0` and leaves the lone single number:
$$\text{ans} = \text{nums}[0] \oplus \text{nums}[1] \oplus \dots \oplus \text{nums}[n-1]$$

---

## 3. Detailed Step-by-Step Walkthrough

Consider `nums = [4, 1, 2, 1, 2]`:
* `acc = 0`
* `acc ^= 4` $\to$ `4`
* `acc ^= 1` $\to$ `4 ^ 1`
* `acc ^= 2` $\to$ `4 ^ 1 ^ 2`
* `acc ^= 1` $\to$ `4 ^ (1 ^ 1) ^ 2 = 4 ^ 0 ^ 2 = 4 ^ 2`
* `acc ^= 2` $\to$ `4 ^ (2 ^ 2) = 4 ^ 0` = **`4`**.

---

## 4. C++ Solution ($O(N)$ Time, $O(1)$ Space)

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int singleNumber(vector<int>& nums) {
        int acc = 0;
        for (int num : nums) {
            acc ^= num;
        }
        return acc;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N)$ — single pass over nums.

**Space Complexity:** $O(1)$ — single accumulator integer acc.

## 6. Common Mistakes to Avoid

Using a std::unordered_set: Violates the $O(1)$ extra space requirement (O(N) space).

## 7. Interview Follow-Ups & Q&A

**Q:** How does this change if every element appears three times except one appearing once (LeetCode 137)?

**A:** Count set bits modulo 3 across each bit position 0 .. 31 (bitSum[b] = (bitSum[b] + ((num >> b) & 1)) % 3), or use bit-state machines (ones, twos) so triplicates cancel modulo 3.
---
