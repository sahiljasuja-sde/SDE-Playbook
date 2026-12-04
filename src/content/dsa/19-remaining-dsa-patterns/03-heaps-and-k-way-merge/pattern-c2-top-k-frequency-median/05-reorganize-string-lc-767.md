---
title: Reorganize String – LeetCode 767 (Medium)
order: 6
subsection: DSA
---

# Reorganize String – LeetCode 767 (Medium)

* **LeetCode Link:** [LeetCode 767 – Reorganize String](https://leetcode.com/problems/reorganize-string/)
* **Section & Pattern:** Section C – Heaps / K-Way Merge | Pattern C2 – Frequency Max-Heap Greedy Placement
* **Difficulty:** Medium
* **Priority:** **P2 – Important**
* **Companies:** Amazon, Google, Meta, Microsoft, Bloomberg, Uber

---

## 1. Problem Statement
Given a string `s`, **rearrange the characters of `s` so that any two adjacent characters are not the same**.

Return **any possible rearrangement of `s`** or return **`""` if not possible**.

### Examples
* **Example 1:** `s = "aab"` $\rightarrow$ Output: `"aba"`.
* **Example 2:** `s = "aaab"` $\rightarrow$ Even alternating `a_a_a_` requires at least `3` `'a'`s separated by `2` slots (`a b a _`), impossible with only one `'b'` $\rightarrow$ Output: `""`.

---

## 2. Key Intuition: Always Pick the Most Frequent Available Character Different from `ans.back()`

If a character appears `cnt` times in a string of length `N`, it can be placed without adjacent duplicates **if and only if** `cnt <= (N + 1) / 2`:
1. Count character frequencies in `freq[26]`. If any `freq[c] > (s.size() + 1) / 2`, return `""` immediately.
2. Push `{count, ch}` into a **max-heap** (`priority_queue<pair<int, char>>`).
3. Maintain a `prev` pair `{prevCount, prevChar}` (initially `{0, '\0'}`) held back from the previous step so the **same character is never placed twice in a row**:
   * Pop `{cnt, ch}` from `maxHeap`.
   * Append `ch` to `ans`.
   * If `prev.first > 0`, push `prev` back into `maxHeap` (it is now eligible again after `ch` was placed!).
   * Set `prev = {cnt - 1, ch}` (so `ch` cannot be popped on the *immediately* following step).
4. Return `ans`.

---

## 3. Detailed Step-by-Step Walkthrough

Consider `s = "aab"`:
* Max count is `2 <= (3 + 1) / 2 = 2` (valid). Heap: `[{2, 'a'}, {1, 'b'}]`, `prev = {0, '\0'}`.
* Step 1: pop `{2, 'a'}` $\to$ `ans = "a"`, push `{0, '\0'}` (ignored), `prev = {1, 'a'}`. Heap: `[{1, 'b'}]`.
* Step 2: pop `{1, 'b'}` $\to$ `ans = "ab"`, push `{1, 'a'}` back to heap, `prev = {0, 'b'}`. Heap: `[{1, 'a'}]`.
* Step 3: pop `{1, 'a'}` $\to$ `ans = "aba"`, `prev` has count `0` (`prev = {0, 'a'}`). Heap empty.
* Return **`"aba"`**.

---

## 4. C++ Solution ($O(N)$ Time, $O(1)$ Space)

```cpp
#include <string>
#include <vector>
#include <queue>
#include <utility>
using namespace std;

class Solution {
public:
    string reorganizeString(string s) {
        int n = static_cast<int>(s.size());
        vector<int> freq(26, 0);
        int maxAllowed = (n + 1) / 2;

        for (char ch : s) {
            int idx = ch - 'a';
            ++freq[idx];
            if (freq[idx] > maxAllowed) {
                return "";
            }
        }

        priority_queue<pair<int, char>> maxHeap;
        for (int i = 0; i < 26; ++i) {
            if (freq[i] > 0) {
                maxHeap.push({freq[i], static_cast<char>('a' + i)});
            }
        }

        string ans;
        ans.reserve(n);
        pair<int, char> prev = {0, '\0'};

        while (!maxHeap.empty()) {
            auto [cnt, ch] = maxHeap.top();
            maxHeap.pop();

            ans.push_back(ch);

            if (prev.first > 0) {
                maxHeap.push(prev);
            }

            prev = {cnt - 1, ch};
        }

        return ans;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N)$ — at most 26 characters in the heap (O(1) per operation), over N output characters.

**Space Complexity:** $O(1)$ auxiliary space (freq and maxHeap are bounded by alphabet size 26).

## 6. Common Mistakes to Avoid

Pushing prev back before pushing ch to ans: Would allow prevChar to be popped and placed right next to itself.

## 7. Interview Follow-Ups & Q&A

**Q:** How does this generalize if identical characters must be at least k positions apart (LeetCode 358)?

**A:** Instead of holding back just 1 prev item, hold up to k - 1 items in a cooldown queue and re-enqueue the oldest cooled-down item after k steps.
---
