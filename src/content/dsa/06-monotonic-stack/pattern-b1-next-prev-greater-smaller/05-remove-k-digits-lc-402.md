---
title: Remove K Digits – LeetCode 402 (Medium)
order: 6
subsection: DSA
---

# Remove K Digits – LeetCode 402 (Medium)

* **LeetCode Link:** [LeetCode 402 – Remove K Digits](https://leetcode.com/problems/remove-k-digits/)
* **Section & Pattern:** Section B – Monotonic Stack | Pattern B1 – Monotonic Increasing Stack Greedy
* **Difficulty:** Medium
* **Priority:** **P2 – Important**
* **Companies:** Amazon, Meta, Microsoft, Google, Bloomberg, ByteDance

---

## 1. Problem Statement
Given string `num` representing a non-negative integer and an integer `k`, **return the smallest possible integer after removing `k` digits from `num`**.

The returned string should **not contain any leading zeros** (except `"0"` itself if the resulting number is zero).

### Examples
* **Example 1:** `num = "1432219", k = 3` $\rightarrow$ Remove `4, 3, 2` $\rightarrow$ Output: `"1219"`
* **Example 2:** `num = "10200", k = 1` $\rightarrow$ Remove `1` $\rightarrow$ `"0200"` $\to$ strip leading zeros $\rightarrow$ Output: `"200"`
* **Example 3:** `num = "10", k = 2` $\rightarrow$ Remove all digits $\rightarrow$ Output: `"0"`

---

## 2. Key Intuition: Make Most-Significant Digits as Small as Possible

Removing an earlier digit shrinks the number far more than removing a later digit of the same magnitude. If a digit `d` is followed by a **smaller** digit (`res.back() > d`), popping `res.back()` while `k > 0` makes the prefix lexicographically smaller:
1. Build `res` as a **monotonically non-decreasing** string/stack:
   * While `!res.empty() && k > 0 && res.back() > ch`:
     * `res.pop_back();`
     * `--k;`
   * `res.push_back(ch);`
2. If `k > 0` remains after the loop (e.g., `num = "12345"`), pop `k` characters from the **end** (`while (k > 0 && !res.empty()) { res.pop_back(); --k; }`), since the digits are already non-decreasing and removing the largest trailing digits gives the minimum value.
3. Strip leading `'0'`s, and if empty, return `"0"`.

---

## 3. Detailed Step-by-Step Walkthrough

Consider `num = "1432219", k = 3`:
* `'1'` $\to$ `"1"` (`k = 3`)
* `'4'` $\to$ `"14"` (`k = 3`)
* `'3'`: `4 > 3` $\to$ pop `'4'` (`k = 2`); push `'3'` $\to$ `"13"`.
* `'2'`: `3 > 2` $\to$ pop `'3'` (`k = 1`); push `'2'` $\to$ `"12"`.
* `'2'`: `2 <= 2` $\to$ push `'2'` $\to$ `"122"` (`k = 1`).
* `'1'`: `2 > 1` $\to$ pop `'2'` (`k = 0`); push `'1'` $\to$ `"121"`.
* `'9'`: `k == 0` $\to$ push `'9'` $\to$ `"1219"`.
* No leading zeros $\implies$ return **`"1219"`**.

---

## 4. C++ Solution ($O(N)$ Time, $O(N)$ Space)

```cpp
#include <string>
using namespace std;

class Solution {
public:
    string removeKdigits(string num, int k) {
        string st; // Monotonic non-decreasing character stack
        st.reserve(num.size());

        for (char ch : num) {
            while (!st.empty() && k > 0 && st.back() > ch) {
                st.pop_back();
                --k;
            }
            st.push_back(ch);
        }

        // If removals remain (e.g., non-decreasing digits), remove from the right end
        while (k > 0 && !st.empty()) {
            st.pop_back();
            --k;
        }

        // Strip leading zeros
        size_t firstNonZero = 0;
        while (firstNonZero < st.size() && st[firstNonZero] == '0') {
            ++firstNonZero;
        }

        string result = st.substr(firstNonZero);
        return result.empty() ? "0" : result;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N)$ where $N = \text{num.size()}$ — each character is pushed once and popped at most once.

**Space Complexity:** $O(N)$ for st and the resulting string.

## 6. Common Mistakes to Avoid

- **Forgetting to decrement k when k > 0 after the main loop:** On "1234" with k = 2, the main loop never pops, so you must trim 2 trailing digits to get "12"
- **Returning "" instead of "0" when all digits are zero or removed:** 
- **Always check result.empty() ? "0" :** result.

## 7. Interview Follow-Ups & Q&A

**Q:** Why does a monotonic increasing stack remove larger digits while a monotonic decreasing stack finds next greater elements?

**A:** In Next Greater Element, we pop smaller elements because a larger incoming element answers them; in Remove K Digits, we pop larger preceding elements because a smaller incoming digit can take their higher-place-value slot to make the number smaller

---

Reply **`next`** for **Batch 8**: **Section B: Monotonic Stack — Pattern B1** (**#6 Remove Duplicate Letters (LC 316)**, **#7 Next Greater Node In Linked List (LC 1019)**, and **#8 Number of Visible People in a Queue (LC 1944)**)!
