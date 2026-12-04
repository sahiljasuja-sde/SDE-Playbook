---
title: Min Stack
order: 36
subsection: "Stack, Queue & Monotonic"
difficulty: Medium
leetcode: https://leetcode.com/problems/min-stack/
tags: [dsa, cpp, faang-160, stack, design]
---

# LeetCode 155 — Min Stack

**LeetCode:** [Min Stack](https://leetcode.com/problems/min-stack/)

## Problem

Design a stack that supports `push`, `pop`, `top`, and retrieving the minimum element in **constant $O(1)$ time** for every operation.

**Example:**
```text
Input:  push(-2), push(0), push(-3), getMin(), pop(), top(), getMin()
Output: -3, 0, -2
Explanation: Storing the running prefix minimum alongside each stack frame preserves O(1) rollback on pop().
```

---

## Optimal Approach: Prefix-Minimum Snapshot Pair Stack

### 1. Core Intuition

When the current minimum is popped off a stack, we need immediate $O(1)$ access to the *previous* minimum without scanning the remaining elements. Because stack insertions and removals happen strictly at one end, the minimum of any stack prefix is immutable until that prefix is popped:
1. Store `pair<int, int>` (`{value, minSoFar}`) in a `vector` (or maintain two synchronized stacks `mainSt` and `minSt`).
2. On `push(val)`: compute `currMin = st.empty() ? val : min(val, st.back().second)` and push `{val, currMin}`.
3. On `pop()`, `top()`, and `getMin()`: execute in $O(1)$ via `st.pop_back()`, `st.back().first`, and `st.back().second`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

class MinStack {
    vector<pair<int, int>> st; // {val, min_at_or_below}

public:
    MinStack() = default;

    void push(int val) {
        int currMin = st.empty() ? val : min(val, st.back().second);
        st.emplace_back(val, currMin);
    }

    void pop() {
        st.pop_back();
    }

    int top() {
        return st.back().first;
    }

    int getMin() {
        return st.back().second;
    }
};
```

### 3. Detailed Dry Run

- `push(-2)` $\rightarrow$ `st = [{-2, -2}]`
- `push(0)` $\rightarrow$ `st = [{-2, -2}, {0, -2}]`
- `push(-3)` $\rightarrow$ `st = [{-2, -2}, {0, -2}, {-3, -3}]`
- `getMin()` $\rightarrow$ returns `-3`.
- `pop()` $\rightarrow$ removes `{-3, -3}`, `st = [{-2, -2}, {0, -2}]`.
- `top()` $\rightarrow$ returns `0`.
- `getMin()` $\rightarrow$ returns `-2`.

### 4. Why This Works

Binding each pushed value with the prefix minimum at that stack height guarantees exact historical minimum restoration upon `pop()` with contiguous cache-friendly `std::vector` storage.

### 5. Important Edge Cases & Follow-Ups

- **Duplicate minimums (`push(1), push(1), pop(), getMin()`):** Each copy of `1` records `min = 1` in its frame, so popping one copy leaves `getMin() == 1` intact.
- **Follow-up — $O(1)$ extra space optimization:** Store `long long diff = (long long)val - minVal` on a single stack; whenever `diff < 0`, update `minVal = val`, and on `pop()` restore `prevMin = minVal - diff` when `st.top() < 0`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(1)$ per operation | All four methods access or modify only the top element of the vector. |
| **Space** | $O(n)$ | Stores one `{val, min}` pair per active element. |

> **Interview Pattern:** Prefix-Aggregate Stack Frame (`{val, prefixMin}`). Any associative prefix aggregate (`min`, `max`, `gcd`) can be maintained in $O(1)$ across stack `push`/`pop` by snapshotting it in each frame.
