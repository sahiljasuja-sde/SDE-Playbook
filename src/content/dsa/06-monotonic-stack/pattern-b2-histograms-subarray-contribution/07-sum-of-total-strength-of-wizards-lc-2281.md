---
title: Sum of Total Strength of Wizards – LeetCode 2281 (Hard)
order: 8
subsection: DSA
---

# Sum of Total Strength of Wizards – LeetCode 2281 (Hard)

* **LeetCode Link:** [LeetCode 2281 – Sum of Total Strength of Wizards](https://leetcode.com/problems/sum-of-total-strength-of-wizards/)
* **Section & Pattern:** Section B – Monotonic Stack | Pattern B2 – Monotonic Stack + Double Prefix Sum
* **Difficulty:** Hard
* **Priority:** **P3 – Advanced**
* **Companies:** Google, Amazon, Meta, Microsoft, ByteDance

---

## 1. Problem Statement
As the ruler of a kingdom, you have an array `strength` of `n` integers where `strength[i]` represents the strength of the `i`-th wizard. For a **contiguous group of wizards** `strength[l..r]` (`0 <= l <= r < n`), its **total strength** is defined as:
$$\min_{l \le i \le r} \text{strength}[i] \times \sum_{j=l}^{r} \text{strength}[j]$$

Return the **sum of the total strengths of all contiguous groups of wizards**, **modulo `10^9 + 7`**.

### Examples
* **Example 1:** `strength = [1, 3, 1, 2]` $\rightarrow$ Output: **`44`**.

---

## 2. Key Intuition: Summing Subarray Sums Over `[L .. R]` Using Prefix-of-Prefix Sums

Suppose index `m` is the **minimum** across all subarrays `[l .. r]` where:
* `l` can range from `L` to `m` (`leftChoices = m - L + 1` choices), and
* `r` can range from `m` to `R` (`rightChoices = R - m + 1` choices),
with strict inequality on one side (`strength[i] <= strength[st.top()]` on pop) to prevent duplicate tie counts.

For a fixed minimum `val = strength[m]`, we need:
$$\text{val} \times \sum_{l=L}^{m} \sum_{r=m}^{R} \text{sum}(l, r)$$

Using `P[k]` = prefix sum of `strength[0 .. k - 1]` and `PP[k]` = prefix sum of `P[0 .. k - 1]`:
* Every `l in [L .. m]` has `rightChoices` choices for `r`, and every `r in [m .. R]` has `leftChoices` choices for `l`:
  $$\sum_{l=L}^{m} \sum_{r=m}^{R} (P[r + 1] - P[l]) = \text{leftChoices} \cdot \sum_{r=m}^{R} P[r + 1] - \text{rightChoices} \cdot \sum_{l=L}^{m} P[l]$$
* Each range sum of `P` is evaluated in **$O(1)$** via `PP`!

---

## 3. C++ Solution ($O(N)$ Time, $O(N)$ Space)

```cpp
#include <vector>
#include <stack>
using namespace std;

class Solution {
public:
    int totalStrength(vector<int>& strength) {
        constexpr long long MOD = 1000000007LL;
        int n = static_cast<int>(strength.size());

        // P[i + 1] = sum of strength[0..i]
        vector<long long> P(n + 1, 0);
        for (int i = 0; i < n; ++i) {
            P[i + 1] = (P[i] + strength[i]) % MOD;
        }

        // PP[i + 1] = sum of P[0..i]
        vector<long long> PP(n + 2, 0);
        for (int i = 0; i <= n; ++i) {
            PP[i + 1] = (PP[i] + P[i]) % MOD;
        }

        stack<int> st; // Increasing stack of indices
        long long total = 0;

        for (int i = 0; i <= n; ++i) {
            int curVal = (i == n) ? 0 : strength[i];
            while (!st.empty() && curVal <= strength[st.top()]) {
                int m = st.top();
                st.pop();

                int L = st.empty() ? 0 : (st.top() + 1);
                int R = i - 1;

                long long leftCnt = m - L + 1;
                long long rightCnt = R - m + 1;

                // Sum of P[r + 1] for r in [m .. R] => sum of P[m + 1 .. R + 1]
                long long sumRightP = (PP[R + 2] - PP[m + 1] + MOD) % MOD;
                // Sum of P[l] for l in [L .. m]
                long long sumLeftP = (PP[m + 1] - PP[L] + MOD) % MOD;

                long long subRangeSum = (leftCnt * sumRightP % MOD - rightCnt * sumLeftP % MOD + MOD) % MOD;
                long long contrib = (static_cast<long long>(strength[m]) % MOD) * subRangeSum % MOD;
                total = (total + contrib) % MOD;
            }
            st.push(i);
        }

        return static_cast<int>(total);
    }
};

```

## 4. Complexity Analysis

**Time Complexity:** $O(N)$ — prefix arrays and monotonic stack pass are all linear.

**Space Complexity:** $O(N)$ for P, PP, and st.

## 5. Common Mistakes to Avoid

Forgetting + MOD before % MOD on modular subtractions: In C++, (a - b) % MOD can be negative when a < b; always write ((a - b) % MOD + MOD) % MOD.

## 6. Interview Follow-Ups & Q&A

**Q:** Why do we need PP (prefix sum of prefix sums) instead of just P?

**A:** Because we are summing P[r + 1] over a range of right endpoints r and P[l] over a range of left endpoints l—taking a prefix sum of P lets us query a sum of prefix sums in $O(1)$.
---
