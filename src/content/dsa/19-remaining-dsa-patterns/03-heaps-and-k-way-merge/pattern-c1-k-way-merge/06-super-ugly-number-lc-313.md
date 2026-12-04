---
title: Super Ugly Number – LeetCode 313 (Medium)
order: 7
subsection: DSA
---

# Super Ugly Number – LeetCode 313 (Medium)

* **LeetCode Link:** [LeetCode 313 – Super Ugly Number](https://leetcode.com/problems/super-ugly-number/)
* **Section & Pattern:** Section C – Heaps / K-Way Merge | Pattern C1 – K-Prime Frontier
* **Difficulty:** Medium
* **Priority:** **P2 – Important**
* **Companies:** Google, Amazon, Microsoft, Meta, Bloomberg

---

## 1. Problem Statement
A **super ugly number** is a positive integer whose **prime factors are in the array `primes`**.

Given an integer `n` and an array of integers `primes`, **return the `n`-th super ugly number** (`1`-indexed; `1` is the 1st super ugly number).

The `n`-th super ugly number is guaranteed to fit in a **32-bit signed integer** (though intermediate candidate products can exceed `INT_MAX`, so compute candidates in `long long`).

### Examples
* **Example 1:** `n = 12, primes = [2, 7, 13, 19]` $\rightarrow$ Output: **`32`**.
* **Example 2:** `n = 1, primes = [2, 3, 5]` $\rightarrow$ Output: **`1`**.

---

## 2. Key Intuition: `K` Monotonic Streams Using a Min-Heap

With `k = primes.size()` primes, there are `k` sorted streams where prime `primes[j]` is currently paired with `ugly[ptr[j]]`:
1. Initialize `ugly[0] = 1` and a min-heap holding `{static_cast<long long>(primes[j]) * 1, j, 0}` for each prime index `j` (`0 <= j < k`).
2. For `i = 1 .. n - 1`:
   * Peek `long long nextVal = minHeap.top().val;`.
   * **Pop and advance every entry in the heap whose `val == nextVal`** (`while (!minHeap.empty() && minHeap.top().val == nextVal)`):
     * Pop `cur`, increment `int nextIdx = cur.uglyIdx + 1;`, and push `{static_cast<long long>(primes[cur.primeIdx]) * ugly[nextIdx], cur.primeIdx, nextIdx}`!
   * Store `ugly[i] = static_cast<int>(nextVal);`.

Popping **all** heap entries equal to `nextVal` before moving to `i + 1` automatically deduplicates equal products across different primes/indices!

---

## 3. Detailed Step-by-Step Walkthrough

Consider `n = 6, primes = [2, 7]`, `ugly = [1, 0, 0, 0, 0, 0]`:
* Heap initially: `{2, primeIdx=0, uglyIdx=0}`, `{7, primeIdx=1, uglyIdx=0}`.
* `i = 1`: `nextVal = 2` (from prime `2` * `ugly[0]=1`). Pop `{2, 0, 0}`, push `{2 * ugly[1]=?, 0, 1}` once `ugly[1] = 2` is set $\to$ push `{4, 0, 1}`. `ugly[1] = 2`.
* `i = 2`: `nextVal = 4` $\to$ pop `{4, 0, 1}`, push `{2 * ugly[2]=?, 0, 2}` once `ugly[2] = 4` is set $\to$ push `{8, 0, 2}`. `ugly[2] = 4`.
* `i = 3`: `nextVal = 7` $\to$ pop `{7, 1, 0}`, push `{7 * ugly[1] = 14, 1, 1}`. `ugly[3] = 7`.
* `i = 4`: `nextVal = 8` $\to$ pop `{8, 0, 2}`, push `{16, 0, 3}`. `ugly[4] = 8`.
* `i = 5`: `nextVal = 14` $\to$ pop `{14, 1, 1}`, push `{56, 1, 2}`. `ugly[5] = 14`.

---

## 4. C++ Solution ($O(N \log K)$ Time, $O(N + K)$ Space)

```cpp
#include <vector>
#include <queue>
using namespace std;

class Solution {
private:
    struct Candidate {
        long long val;
        int primeIdx;
        int uglyIdx;

        bool operator>(const Candidate& other) const {
            return val > other.val;
        }
    };

public:
    int nthSuperUglyNumber(int n, vector<int>& primes) {
        int k = static_cast<int>(primes.size());
        vector<int> ugly(n, 0);
        ugly[0] = 1;

        priority_queue<Candidate, vector<Candidate>, greater<Candidate>> minHeap;
        for (int j = 0; j < k; ++j) {
            minHeap.push({static_cast<long long>(primes[j]), j, 0});
        }

        for (int i = 1; i < n; ++i) {
            long long nextVal = minHeap.top().val;
            ugly[i] = static_cast<int>(nextVal);

            // Pop all tied candidates equal to `nextVal` and advance each one's `uglyIdx`
            while (!minHeap.empty() && minHeap.top().val == nextVal) {
                Candidate cur = minHeap.top();
                minHeap.pop();

                int nextUglyIdx = cur.uglyIdx + 1;
                long long nextCand = static_cast<long long>(primes[cur.primeIdx]) * ugly[nextUglyIdx];
                minHeap.push({nextCand, cur.primeIdx, nextUglyIdx});
            }
        }

        return ugly[n - 1];
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N \log K)$ — n - 1 super ugly numbers are generated, and each heap push/pop takes $O(\log K)$ time.

**Space Complexity:** $O(N + K)$ — ugly has size n and minHeap has size k.

## 6. Common Mistakes to Avoid

Computing primes[j] * ugly[idx] in 32-bit int: Intermediate products can overflow INT_MAX even when the final n-th super ugly number fits in 32-bit int; always compute in long long.

## 7. Interview Follow-Ups & Q&A

**Q:** Why do we compute nextCand after setting ugly[i] = static_cast<int>(nextVal)?

**A:** Because nextUglyIdx can equal i (i is the latest entry populated in ugly), so ugly[nextUglyIdx] is guaranteed to be already initialized.
---
