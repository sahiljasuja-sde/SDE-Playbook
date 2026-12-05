---
title: Section B – Pattern B1: Next / Previous Greater or Smaller Element — Concept Guide
order: 1
subsection: DSA
---

# Section B – Pattern B1: Next / Previous Greater or Smaller Element — Concept Guide

* **Section:** Section B – Monotonic Stack
* **Pattern:** Pattern B1 – Next / Previous Greater or Smaller Element
* **Priority:** **P1 – Must Do** (8 High-Yield Questions)
* **Target Companies:** Google, Amazon, Meta, Microsoft, Apple, Bloomberg, Uber, Atlassian
* **Key Data Structure:** `std::stack<int>` (typically storing **indices** rather than values)

---

## 1. Core Concept & Intuition

A **monotonic stack** keeps elements (usually **indices**) in **strictly increasing or decreasing order** of their corresponding values as we scan an array.

Whenever an incoming element `nums[i]` **violates** the stack's monotonicity invariant, we **pop** elements from the top of the stack—and `nums[i]` (or index `i`) is the **first element to the right** that breaks their dominance!

### Quick Mental Rule
* **Need Next Greater Element (to the right)** $\implies$ **Monotonically Decreasing Stack** (pop while `nums[i] > nums[st.top()]`).
* **Need Next Smaller Element (to the right)** $\implies$ **Monotonically Increasing Stack** (pop while `nums[i] < nums[st.top()]`).

Why store **indices** instead of values? Because an index `idx` gives you **both** `nums[idx]` (the value) and distance/span calculations (`i - idx`) in $O(1)$!

---

## 2. Standard C++ Template (Next Greater Index / Distance)
```cpp
#include <vector>
#include <stack>
using namespace std;

vector<int> nextGreaterWaitDays(const vector<int>& temps) {
    int n = static_cast<int>(temps.size());
    vector<int> ans(n, 0);
    stack<int> st; // Monotonic decreasing stack of indices

    for (int i = 0; i < n; ++i) {
        while (!st.empty() && temps[i] > temps[st.top()]) {
            int prevIdx = st.top();
            st.pop();
            ans[prevIdx] = i - prevIdx;
        }
        st.push(i);
    }

    return ans;
}

```

## 3. Master Problem Checklist (Pattern B1)

| # | Problem | LeetCode | Difficulty | Core variation |
| ---: | --- | ---: | --- | --- |
| 1 | Daily Temperatures | LC 739 | Medium | Next warmer day index gap i - prevIdx |
| 2 | Next Greater Element I | LC 496 | Easy | Monotonic stack on nums2 + hash map lookup for nums1 |
| 3 | Next Greater Element II | LC 503 | Medium | Circular array scan over 2 * n steps using i % n |
| 4 | Online Stock Span | LC 901 | Medium | Streaming monotonic decreasing stack storing {price, span} |
| 5 | Remove K Digits | LC 402 | Medium | Monotonic increasing digits; pop larger preceding digits while k > |
| 6 | Remove Duplicate Letters | LC 316 | Medium | Monotonic stack + remaining frequency count + inStack guard |
| 7 | Next Greater Node In Linked List | LC 1019 | Medium | Extract list to vector + standard monotonic decreasing stack |
| 8 | Number of Visible People in a Queue | LC 1944 | Hard | Right-to-left or pop-counting monotonic decreasing stack |

## 4. Common Pitfalls & Interview Tips

- **Amortized $O(N)$ Time:** Although there is a while loop inside a for loop, each of the $N$ indices is pushed onto the stack once and popped at most once, giving $2
- **N$ total stack operations = $O(N)$ amortized time.

Strict > vs. Non-Strict >=:** Decide carefully whether equal values should pop (>=) or stay on the stack (>)—for example, in Daily Temperatures, a strictly warmer day requires temps[i] > temps[st.top()]

---
