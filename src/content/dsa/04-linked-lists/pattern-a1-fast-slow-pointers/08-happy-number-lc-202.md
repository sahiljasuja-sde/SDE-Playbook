---
title: Happy Number – LeetCode 202 (Easy)
order: 9
subsection: DSA
---

# Happy Number – LeetCode 202 (Easy)

* **LeetCode Link:** [LeetCode 202 – Happy Number](https://leetcode.com/problems/happy-number/)
* **Section & Pattern:** Section A – Linked List | Pattern A1 – Fast & Slow Pointers (Implicit Sequence Cycle Detection)
* **Difficulty:** Easy
* **Priority:** **P2 – Important**
* **Companies:** Google, Amazon, Meta, Microsoft, Apple, Uber, Airbnb

---

## 1. Problem Statement
Write an algorithm to determine if a positive integer `n` is **happy**.

A **happy number** is defined by the following process:
1. Starting with any positive integer, replace the number by the **sum of the squares of its digits**.
2. Repeat the process until the number equals `1` (where it will stay forever), or it **loops endlessly in a cycle** that does not include `1`.
3. Return `true` if `n` reaches `1`, and `false` if it enters a non-`1` cycle.

### Examples
* **Example 1:** `n = 19`
  * $1^2 + 9^2 = 82$
  * $8^2 + 2^2 = 68$
  * $6^2 + 8^2 = 100$
  * $1^2 + 0^2 + 0^2 = 1 \rightarrow$ Output: `true`
* **Example 2:** `n = 2` $\rightarrow$ enters cycle `4 -> 16 -> 37 -> 58 -> 89 -> 145 -> 42 -> 20 -> 4` $\rightarrow$ Output: `false`

---

## 2. Key Intuition: Why Every Sequence Must Terminate or Cycle (No Divergence to $\infty$)

Can the sum-of-squared-digits sequence grow infinitely large? **No!**
* For any 3-digit number $\le 999$, the maximum next value is $9^2 + 9^2 + 9^2 = 243$.
* For any $d$-digit number ($d \ge 4$), the number itself is $\ge 10^{d-1}$, while the next value is at most $81d < 10^{d-1}$—so every number $\ge 1000$ strictly shrinks!
* Thus, every sequence is trapped inside a finite state space $[1, 243]$ after the first step, meaning it is **mathematically guaranteed** to either hit `1` or enter a cycle!

Using **Floyd's Tortoise & Hare**:
* `slow = sumOfSquares(slow)` (1 transition per step)
* `fast = sumOfSquares(sumOfSquares(fast))` (2 transitions per step)
* Loop until `fast == 1` (happy!) or `slow == fast` (cycle detected!).

---

## 3. Detailed Step-by-Step Walkthrough

Consider `n = 19`:
| Step | `slow` | `fast` | Status |
| :--- | :--- | :--- | :--- |
| Init | `19` | `19` | Start |
| 1 | `82` | `68` (`19 -> 82 -> 68`) | `fast != 1` and `slow != fast` |
| 2 | `68` | **`1`** (`68 -> 100 -> 1`) | **`fast == 1`** $\rightarrow$ return **`true`**! |

Consider `n = 2`:
* Sequence: `2 -> 4 -> 16 -> 37 -> 58 -> 89 -> 145 -> 42 -> 20 -> 4 -> ...`
* `slow` and `fast` eventually meet at `20` (`slow == fast != 1`) $\rightarrow$ return **`false`**.

---

## 4. C++ Solution (Optimal $O(1)$ Space)

```cpp
class Solution {
private:
    int sumOfSquares(int num) {
        int total = 0;
        while (num > 0) {
            int digit = num % 10;
            total += digit * digit;
            num /= 10;
        }
        return total;
    }

public:
    bool isHappy(int n) {
        int slow = n;
        int fast = n;

        do {
            slow = sumOfSquares(slow);
            fast = sumOfSquares(sumOfSquares(fast));
        } while (fast != 1 && slow != fast);

        return fast == 1;
    }
};

```

### Line-by-Line Explanation

sumOfSquares(int num): Extracts digits from right to left using % 10 and / 10 in $O(\log_{10}(\text{num}))$ time without converting num to a string.do { ... } while (fast != 1 && slow != fast);: Handles n = 1 cleanly (sumOfSquares(1) == 1, exits immediately and returns true) and avoids false slow == fast at initialization.

## 5. Complexity Analysis

**Time Complexity:** $O(\log N)$ — the first step reduces n from $O(\log N)$ digits to $\le 243$, after which at most $243$ steps occur before hitting 1 or colliding in a cycle.

**Space Complexity:** $O(1)$ — avoids storing visited numbers in an unordered_set<int>.

## 6. Common Mistakes to Avoid

Using while (slow != fast) before advancing once: Since slow and fast both start at n, a pre-test while loop never executes and always returns n == 1. Always use a do-while loop (or initialize fast = sumOfSquares(n)).

## 7. Interview Follow-Ups & Q&A

**Q:** How else can you detect the cycle in $O(1)$ space without Floyd's two pointers?

**A:** Every unhappy number eventually enters the single universal cycle containing 4 (4 -> 16 -> 37 -> 58 -> 89 -> 145 -> 42 -> 20 -> 4), so checking while (n != 1 && n != 4) n = sumOfSquares(n); also works—though Floyd's algorithm requires zero domain-specific magic constants and generalizes to any functional sequence.
---

Reply **`next`** for **Batch 3**: **Section 

**A:** Linked List — Pattern A2: In-Place Reversal of Linked List** (**Concept Overview + Reverse Linked List (LC 206), Reverse Linked List II (LC 92), Reverse Nodes in k-Group (LC 25), Swap Nodes in Pairs (LC 24)**)!
