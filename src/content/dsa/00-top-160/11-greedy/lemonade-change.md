---
title: Lemonade Change
order: 131
subsection: "Greedy"
difficulty: Easy
leetcode: https://leetcode.com/problems/lemonade-change/
tags: [dsa, cpp, faang-160, greedy, simulation, arrays]
---

# LeetCode 860 — Lemonade Change

**LeetCode:** [Lemonade Change](https://leetcode.com/problems/lemonade-change/)

## Problem

At a lemonade stand, each lemonade costs `$5`. Customers are standing in a queue to buy from you and order one at a time (in the order specified by `bills`). Each customer will only buy one lemonade and pay with either a `$5`, `$10`, or `$20` bill. You must provide the correct change to each customer so that the net transaction is that the customer pays `$5`. Note that you do not have any change in hand at first. Return `true` if you can provide every customer with the correct change, or `false` otherwise.

**Example:**
```text
Input:  bills = {5, 5, 5, 10, 20}
Output: true
Explanation: Collect three $5s, return one $5 for the $10 (leaving two $5s and one $10), then return $10 + $5 for the $20.
```

---

## Optimal Approach: Universal-Denomination Preservation Greedy ($O(1)$ Space)

### 1. Core Intuition

`$5` bills are strictly more versatile than `$10` bills because `$5` bills can make change for **both** `$10` and `$20` customers, whereas `$10` bills can **only** be used for `$20` customers (and `$20` bills are never returned as change):
- On `$5`: increment `++fives`.
- On `$10`: must return one `$5` (`if (fives == 0) return false; --fives; ++tens;`).
- On `$20` (requires `$15` change): greedily spend **`$10 + $5`** first whenever `tens > 0 && fives > 0` to conserve precious `$5` bills; only fall back to **`3 x $5`** when `tens == 0`.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    bool lemonadeChange(vector<int>& bills) {
        int fives = 0;
        int tens = 0;

        for (int bill : bills) {
            if (bill == 5) {
                ++fives;
            } else if (bill == 10) {
                if (fives == 0) return false;
                --fives;
                ++tens;
            } else { // bill == 20
                if (tens > 0 && fives > 0) {
                    --tens;
                    --fives;
                } else if (fives >= 3) {
                    fives -= 3;
                } else {
                    return false;
                }
            }
        }

        return true;
    }
};
```

### 3. Detailed Dry Run

**Input:** `bills = {5, 5, 10, 10, 20}`

- `5`: `fives = 1, tens = 0`.
- `5`: `fives = 2, tens = 0`.
- `10`: `fives = 1, tens = 1`.
- `10`: `fives = 0, tens = 2`.
- `20`: `tens > 0` (`2`), `fives == 0` (`< 1`), and `fives < 3` $\rightarrow$ returns `false`!

**Final Output:** `false`

### 4. Why This Works

Any valid change sequence that spends `3 x $5` instead of `$10 + $5` on a `$20` bill can swap `$10` for two `$5`s without reducing future change capability, proving the greedy exchange argument.

### 5. Important Edge Cases & Follow-Ups

- **First customer pays `$10` or `$20`:** `fives == 0` triggers immediate `false`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass over `bills`. |
| **Space** | $O(1)$ | Tracks only two denomination counters (`fives` and `tens`). |

> **Interview Pattern:** Greedy Resource Conservation (spend higher-denomination single-purpose bills first to preserve universal small denominations).
src/content/dsa/faang-160/boats-to-save-people.md   Markdown---
title: Boats to Save People
order: 132
subsection: Greedy
difficulty: Medium
leetcode: https://leetcode.com/problems/boats-to-save-people/
tags: [dsa, cpp, faang-160, greedy, two-pointers, sorting]
---

# LeetCode 881 — Boats to Save People

**LeetCode:** [Boats to Save People](https://leetcode.com/problems/boats-to-save-people/)

## Problem

You are given an array `people` where `people[i]` is the weight of the $i$-th person, and an infinite number of boats where each boat can carry a maximum weight of `limit`. Each boat carries **at most two people** at the same time, provided the sum of the weight of those people is at most `limit`. Return the **minimum number of boats** to carry every given person.

**Example:**
```text
Input:  people = {3, 2, 2, 1}, limit = 3
Output: 3
Explanation: Boats carry (1, 2), (2), and (3) -> 3 boats total.
```

---

## Optimal Approach: Sorted Lightest-Heaviest Two-Pointer Pairing Greedy

### 1. Core Intuition

Because each boat holds **at most 2 people**, consider the heaviest remaining person `people[right]`:
- If `people[right]` cannot pair even with the **lightest** remaining person `people[left]` (`people[left] + people[right] > limit`), then `people[right]` can never share a boat with anyone—assign them a solo boat (`--right; ++boats;`).
- If `people[left] + people[right] <= limit`, pairing `people[right]` with `people[left]` uses 1 boat for 2 people while preserving heavier-than-`left` candidates for future medium-weight pairs (`++left; --right; ++boats;`).

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int numRescueBoats(vector<int>& people, int limit) {
        sort(people.begin(), people.end());

        int left = 0;
        int right = static_cast<int>(people.size()) - 1;
        int boats = 0;

        while (left <= right) {
            if (people[left] + people[right] <= limit) {
                ++left;
            }
            --right;
            ++boats;
        }

        return boats;
    }
};
```

### 3. Detailed Dry Run

**Input:** `people = {3, 5, 3, 4}`, `limit = 5`

- Sorted `people = {3, 3, 4, 5}`, `left = 0, right = 3, boats = 0`.
- Step 1: `3 + 5 = 8 > 5` $\rightarrow$ `5` goes solo (`right = 2, boats = 1`).
- Step 2: `3 + 4 = 7 > 5` $\rightarrow$ `4` goes solo (`right = 1, boats = 2`).
- Step 3: `3 + 3 = 6 > 5` $\rightarrow$ `3` goes solo (`right = 0, boats = 3`).
- Step 4: `left == right == 0` (`3 + 3 > 5` or solo) $\rightarrow$ `right = -1, boats = 4`.

**Final Output:** `4`

### 4. Why This Works

Pairing the heaviest person with the lightest valid partner (rather than the heaviest valid partner) is strictly optimal by an exchange argument: if `people[right]` pairs with `people[k]` (`k > left`), replacing `k` with `left` frees `k` (who is heavier than `left`) to pair with future lighter partners without increasing boat count.

### 5. Important Edge Cases & Follow-Ups

- **Odd number of people where everyone is light (`people = {1, 1, 1}, limit = 5`):** When `left == right`, `people[left] + people[right] <= limit` advances both `++left` and `--right`, cleanly counting 1 final boat without double-counting.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \log n)$ | Sorting `people` takes $O(n \log n)$, followed by an $O(n)$ two-pointer scan. |
| **Space** | $O(\log n)$ | Auxiliary recursion stack space used by `std::sort`. |

> **Interview Pattern:** Two-Cap Sorted Extremes Pairing (`if (arr[l] + arr[r] <= limit) ++l; --r; ++count;`). Standard greedy template whenever container capacity is capped at **2 items**.
