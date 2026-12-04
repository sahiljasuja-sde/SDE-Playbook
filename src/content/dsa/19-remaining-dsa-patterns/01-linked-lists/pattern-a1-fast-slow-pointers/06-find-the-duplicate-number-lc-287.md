---
title: Find the Duplicate Number – LeetCode 287 (Medium)
order: 7
subsection: DSA
---

# Find the Duplicate Number – LeetCode 287 (Medium)

* **LeetCode Link:** [LeetCode 287 – Find the Duplicate Number](https://leetcode.com/problems/find-the-duplicate-number/)
* **Section & Pattern:** Section A – Linked List | Pattern A1 – Fast & Slow Pointers (Implicit Graph Cycle Entry)
* **Difficulty:** Medium
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Microsoft, Google, Meta, Apple, Bloomberg, Adobe, NVIDIA

---

## 1. Problem Statement
Given an array of integers `nums` containing `n + 1` integers where each integer is in the range `[1, n]` inclusive:
* There is **only one repeated number** in `nums` (note: it may appear two or more times, e.g., `[2, 2, 2, 2, 2]`).
* Return this repeated number **without modifying the array `nums`** and using only **$O(1)$ extra space**.

### Examples
* **Example 1:** `nums = [1, 3, 4, 2, 2]` $\rightarrow$ Output: `2`
* **Example 2:** `nums = [3, 1, 3, 4, 2]` $\rightarrow$ Output: `3`
* **Example 3:** `nums = [3, 3, 3, 3, 3]` $\rightarrow$ Output: `3`

---

## 2. Key Intuition: Mapping an Array to a Linked List with a Cycle

Treat `nums` as an **implicit singly linked list** where:
* Each index `i` (`0 .. n`) is a **node**.
* `nums[i]` is the **`next` pointer** from node `i` (`i -> nums[i]`).

Why is a cycle **guaranteed**, and why is the **cycle entry node** the **duplicate number**?
1. **No null pointers (`1 <= nums[i] <= n`):** Every index `0 .. n` points to a valid index in `1 .. n`, so traversal never goes out of bounds.
2. **Index `0` has in-degree `0`:** Because every element is in `[1, n]`, no index points back to `0`. Thus `0` is guaranteed to lie **outside** the cycle as the list's `head`.
3. **Duplicate value = Multiple incoming pointers:** If value `d` appears at least twice (say `nums[i] == d` and `nums[j] == d`), then **both node `i` and node `j` point to node `d`**. By the Pigeonhole Principle, following pointers from `0` must enter a cycle, and the **first node entered by two distinct paths is `d`**—the exact **cycle entry node** from **LeetCode 142**!

---

## 3. Detailed Step-by-Step Walkthrough

Consider `nums = [1, 3, 4, 2, 2]` (indices `0, 1, 2, 3, 4`):
* Pointer mapping: `0 -> 1 -> 3 -> 2 -> 4 -> 2` (cycle is `2 -> 4 -> 2`, entry is `2`).

### Phase 1: Find Collision Inside Cycle
| Iteration | `slow = nums[slow]` | `fast = nums[nums[fast]]` | `slow == fast`? |
| :--- | :--- | :--- | :--- |
| Initial | `0` | `0` | Start |
| 1 | `nums[0] = 1` | `nums[nums[0]] = nums[1] = 3` | No |
| 2 | `nums[1] = 3` | `nums[nums[3]] = nums[2] = 4` | No |
| 3 | `nums[3] = 2` | `nums[nums[4]] = nums[2] = 4` | No |
| 4 | `nums[2] = 4` | `nums[nums[4]] = nums[2] = 4` | **Yes!** Meet at `4` |

### Phase 2: Reset `entry = 0` and Advance Both by 1 Step
| Step | `entry = nums[entry]` | `slow = nums[slow]` | `entry == slow`? |
| :--- | :--- | :--- | :--- |
| Initial | `0` | `4` | No |
| 1 | `nums[0] = 1` | `nums[4] = 2` | No |
| 2 | `nums[1] = 3` | `nums[2] = 4` | No |
| 3 | `nums[3] = 2` | `nums[4] = 2` | **Yes!** Duplicate = **`2`** |

---

## 4. C++ Solution (Optimal $O(N)$ Time, $O(1)$ Space, Read-Only)

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int findDuplicate(vector<int>& nums) {
        int slow = 0;
        int fast = 0;

        // Phase 1: Detect collision inside the cycle
        do {
            slow = nums[slow];
            fast = nums[nums[fast]];
        } while (slow != fast);

        // Phase 2: Find the entrance to the cycle (the duplicate value)
        int entry = 0;
        while (entry != slow) {
            entry = nums[entry];
            slow = nums[slow];
        }

        return entry;
    }
};

```

### Line-by-Line Explanation

int slow = 0, fast = 0;: Starts at index 0 (guaranteed not to be in [1, n], so 0 is outside the cycle).do { ... } while (slow != fast);: Advances slow by 1 hop (nums[slow]) and fast by 2 hops (nums[nums[fast]]) at least once before testing equality.int entry = 0; while (entry != slow): Moves both 1 hop at a time until they meet at the cycle entrance.

## 5. Complexity Analysis

**Time Complexity:** $O(N)$ — both Phase 1 and Phase 2 take at most $O(N)$ hops.

**Space Complexity:** $O(1)$ — uses only three integer variables and never mutates nums.

## 6. Common Mistakes to Avoid

- **Initializing slow = nums[0] and fast = nums[0] instead of 0:** Starting at nums[0] skips the first hop from 0 and breaks the distance equation $F = (k-1)C + b$ unless fast starts at nums[nums[0]]. Starting both at 0 with a do-while loop keeps the exact
- **LC 142 math intact.

Negating nums[abs(x)] or cyclic-sorting nums in-place:** Both mutate the input array, violating the problem's read-only constraint.

## 7. Interview Follow-Ups & Q&A

**Q:** What are alternative approaches if the interviewer relaxes one of the constraints?

**A:**
- **If $O(N)$ space is allowed:** unordered_set<int> in $
- **O(N)$ time.

If modifying nums is allowed:** Index-marking (nums[abs(x)] *= -1) or cyclic sort in $
- **O(N)$ time, $O(1)$ space.

Binary Search on Value Range [1, n]:** Count elements <= mid in $O(N \log N)$ time and $O(1)$ space without mutating nums

---
