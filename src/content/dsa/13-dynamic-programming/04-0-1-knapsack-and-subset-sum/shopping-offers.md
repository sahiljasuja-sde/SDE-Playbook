---
title: Shopping Offers
order: 1035
difficulty: Medium
leetcode: https://leetcode.com/problems/shopping-offers/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, knapsack, memoization]
subsection: "Dynamic Programming - 0/1 Knapsack and Subset Sum"
---

# LeetCode 638 — Shopping Offers

**LeetCode:** [Shopping Offers](https://leetcode.com/problems/shopping-offers/)

## Problem

In LeetCode Store, there are `n` items to sell, each with a `price[i]`. There are also some `special` offers, where `special[i]` is an array of size `n + 1`: `special[i][0 .. n - 1]` is the number of each item included in the offer, and `special[i][n]` is the total price for the offer. Return *the lowest price you have to pay for exactly certain items as given*, where you could make optimal use of the special offers (you are not allowed to buy more items than you want, even if that would lower the overall price).

**Example:**
```text
Input:  price = {2, 5}, special = {{3, 0, 5}, {1, 2, 10}}, needs = {3, 2}
Output: 14
Explanation: Buy offer {1, 2, $10} once plus 2 units of item 0 individually ($4) = $14.
```

---

## Optimal Approach: Bit-Packed Multidimensional State Memoization ($O(\prod \text{needs}_i)$)

### 1. Core Intuition

With at most `n <= 6` items and `needs[i] <= 10`, pack any `needs` vector cleanly into a single 32-bit integer state key (`4 bits` per item: `key |= needs[i] << (4 * i)`) for $O(1)$ hash memoization:
1. **Prune useless offers up front:** Discard any special offer whose bundle price `offer[n]` is greater than or equal to buying those items individually (`sum(offer[i] * price[i])`).
2. **Recursive state transition `dfs(needs)`:**
   - Baseline cost: buy all remaining `needs` at regular retail prices (`sum(needs[i] * price[i])`).
   - For each valid special offer where `offer[i] <= needs[i]` for every item `i`, subtract `offer[i]` from `needs[i]` and take `min(minCost, offer[n] + dfs(nextNeeds))`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <cstdint>
#include <unordered_map>
#include <vector>
using namespace std;

class Solution {
    int n = 0;
    vector<int> unitPrice;
    vector<vector<int>> validOffers;
    unordered_map<uint32_t, int> memo;

    uint32_t encode(const vector<int>& needs) const {
        uint32_t key = 0;
        for (int i = 0; i < n; ++i) {
            key |= (static_cast<uint32_t>(needs[i]) << (4 * i));
        }
        return key;
    }

    int dfs(const vector<int>& needs) {
        uint32_t key = encode(needs);
        auto it = memo.find(key);
        if (it != memo.end()) {
            return it->second;
        }

        // Baseline: buy all remaining items individually
        int minCost = 0;
        for (int i = 0; i < n; ++i) {
            minCost += needs[i] * unitPrice[i];
        }

        // Try applying each beneficial special offer
        for (const auto& offer : validOffers) {
            vector<int> nextNeeds(n);
            bool fits = true;
            for (int i = 0; i < n; ++i) {
                if (offer[i] > needs[i]) {
                    fits = false;
                    break;
                }
                nextNeeds[i] = needs[i] - offer[i];
            }

            if (fits) {
                minCost = min(minCost, offer[n] + dfs(nextNeeds));
            }
        }

        return memo[key] = minCost;
    }

public:
    int shoppingOffers(vector<int>& price, vector<vector<int>>& special, vector<int>& needs) {
        n = static_cast<int>(price.size());
        unitPrice = price;
        validOffers.clear();
        memo.clear();

        // Filter out non-discounted offers
        for (const auto& offer : special) {
            int regularCost = 0;
            for (int i = 0; i < n; ++i) {
                regularCost += offer[i] * price[i];
            }
            if (offer[n] < regularCost) {
                validOffers.push_back(offer);
            }
        }

        return dfs(needs);
    }
};
```

### 3. Detailed Dry Run

**Input:** `price = {2, 5}`, `special = {{3, 0, 5}, {1, 2, 10}}`, `needs = {3, 2}`

- Both offers save money (`5 < 6` and `10 < 12`).
- `dfs({3, 2})`: retail = `3*2 + 2*5 = 16`.
  - Try `{3, 0, 5}`: `5 + dfs({0, 2})` = `5 + 10 = 15`.
  - Try `{1, 2, 10}`: `10 + dfs({2, 0})` = `10 + 4 = 14`.
- Returns `14`.

**Final Output:** `14`

### 4. Why This Works

Because each valid special offer reduces at least one item's need strictly (`offer[i] >= 1` for at least one `i` since `offer[n] < regularCost` and `offer[n] >= 0`), the state transition graph is a strict DAG with no cycles, and bit-packing avoids vector hashing overhead.

### 5. Important Edge Cases & Follow-Ups

- **Zero-cost offers with `0` items (`{0, 0, 0}`):** Filtered out automatically because `offer[n] < regularCost` (`0 < 0` is `false`), preventing infinite self-loops.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(S \cdot \prod_{i=0}^{n-1} (\text{needs}[i] + 1))$ | Evaluates up to $S$ valid offers per reachable multidimensional need tuple. |
| **Space** | $O(\prod_{i=0}^{n-1} (\text{needs}[i] + 1))$ | Memoizes each visited packed integer state in `memo`. |

> **Interview Pattern:** Bit-Packed Vector State Memoization + Dominance Pruning (`offerCost < regularCost`).
