---
title: Candy – LeetCode 135 (Hard)
order: 8
subsection: DSA
---

# Candy – LeetCode 135 (Hard)

* **LeetCode Link:** [LeetCode 135 – Candy](https://leetcode.com/problems/candy/)
* **Section & Pattern:** Pattern 5 – Greedy Algorithms | Two-Pass Neighbor Constraint Satisfaction
* **Difficulty:** Hard
* **Priority:** **P2 – Important**
* **Companies:** Amazon, Google, Meta, Microsoft, Apple, Bloomberg, Uber

---

## 1. Problem Statement
There are `n` children standing in a line. Each child is assigned a rating value given in the integer array `ratings`.

You are giving candies to these children subjected to the following requirements:
1. Each child must have **at least one candy**.
2. Children with a **higher rating** get **more candies** than their **neighbors** (left and/or right).

Return the **minimum number of candies** you need to have to distribute the candies to the children.

### Examples
* **Example 1:** `ratings = [1, 0, 2]` $\rightarrow$ Candies `[2, 1, 2]` $\implies$ sum = **`5`**.
* **Example 2:** `ratings = [1, 2, 2]` $\rightarrow$ Candies `[1, 2, 1]` (`ratings[2] == ratings[1]` does not require more than `ratings[1]`) $\implies$ sum = **`4`**.

---

## 2. Key Intuition: Satisfy Left-Neighbor Rule First, Then Right-Neighbor Rule

A single left-to-right pass ensures `candies[i] > candies[i - 1]` whenever `ratings[i] > ratings[i - 1]`, **but** a descending slope (`ratings[i] > ratings[i + 1]`) might leave `candies[i] <= candies[i + 1]`:
1. Initialize `vector<int> candies(n, 1);`.
2. **Left-to-right pass (`i = 1 .. n - 1`):**
   * If `ratings[i] > ratings[i - 1]`, set `candies[i] = candies[i - 1] + 1;`.
3. **Right-to-left pass (`i = n - 2` down to `0`):**
   * If `ratings[i] > ratings[i + 1]`, set `candies[i] = max(candies[i], candies[i + 1] + 1);` (using `max` preserves a larger count already earned from the left slope!).
4. Sum `candies[0 .. n - 1]`.

---

## 3. Detailed Step-by-Step Walkthrough

Consider `ratings = [1, 2, 2]`:
* Start: `candies = [1, 1, 1]`.
* Left-to-right: `i = 1` (`2 > 1`) $\to$ `candies[1] = 2`; `i = 2` (`2 <= 2`) $\to$ stays `1`. `candies = [1, 2, 1]`.
* Right-to-left: `i = 1` (`2 <= 2`) $\to$ stays `2`; `i = 0` (`1 <= 2`) $\to$ stays `1`.
* Sum = `1 + 2 + 1` = **`4`**.

---

## 4. C++ Solution ($O(N)$ Time, $O(N)$ Space)

```cpp
#include <vector>
#include <algorithm>
using namespace std;

class Solution {
public:
    int candy(vector<int>& ratings) {
        int n = static_cast<int>(ratings.size());
        vector<int> candies(n, 1);

        // Enforce strictly greater than left neighbor when rating is higher
        for (int i = 1; i < n; ++i) {
            if (ratings[i] > ratings[i - 1]) {
                candies[i] = candies[i - 1] + 1;
            }
        }

        // Enforce strictly greater than right neighbor while keeping left-pass gain
        for (int i = n - 2; i >= 0; --i) {
            if (ratings[i] > ratings[i + 1]) {
                candies[i] = max(candies[i], candies[i + 1] + 1);
            }
        }

        int total = 0;
        for (int c : candies) {
            total += c;
        }
        return total;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N)$ — two linear passes plus summation.

**Space Complexity:** $O(N)$ for candies.

## 6. Common Mistakes to Avoid

Writing candies[i] = candies[i + 1] + 1 instead of max(candies[i], candies[i + 1] + 1) in the right-to-left pass: Can shrink candies[i] below candies[i - 1] + 1 at a peak where both ratings[i] > ratings[i - 1] and ratings[i] > ratings[i + 1] hold.

## 7. Interview Follow-Ups & Q&A

**Q:** How can you reduce space complexity from $O(N)$ to $O(1)$?

**A:** Track ascending (up) and descending (down) slope lengths along with a peak height in a single pass, adding slope increments and subtracting peak once if down > peak.
---
