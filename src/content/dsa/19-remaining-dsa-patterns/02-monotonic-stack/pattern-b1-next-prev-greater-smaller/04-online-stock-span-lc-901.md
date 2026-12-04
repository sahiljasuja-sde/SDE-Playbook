---
title: Online Stock Span – LeetCode 901 (Medium)
order: 5
subsection: DSA
---

# Online Stock Span – LeetCode 901 (Medium)

* **LeetCode Link:** [LeetCode 901 – Online Stock Span](https://leetcode.com/problems/online-stock-span/)
* **Section & Pattern:** Section B – Monotonic Stack | Pattern B1 – Streaming Monotonic Decreasing Stack
* **Difficulty:** Medium
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Meta, Microsoft, Google, Bloomberg, Adobe

---

## 1. Problem Statement
Design an algorithm that collects **daily price quotes** for some stock and returns the **span** of that stock's price for the current day.

The **span** of the stock's price in one day is defined as the **maximum number of consecutive days** (starting from that day and going **backward**) for which the stock price was **less than or equal to** the price of that day.

For example, if the prices of the stock over the last four days are `[7, 2, 1, 2]` and the price of the stock today is `2`, then the span of today is `4` because starting from today, the prices of the last `4` days (`2`, `1`, `2`, and `7`? Wait—let's be exact: `[7, 2, 1, 2]` + today `2` has consecutive `<= 2` going backward: today `2` (1), prev `2` (2), prev `1` (3), prev `2` (4), then `7 > 2` stops—so `4` consecutive days including today!).

### Example
```text
StockSpanner spanner;
spanner.next(100); // return 1  ([100])
spanner.next(80);  // return 1  ([80])
spanner.next(60);  // return 1  ([60])
spanner.next(70);  // return 2  ([70, 60] — 70 >= 60, stops at 80)
spanner.next(60);  // return 1  ([60] — stops at 70)
spanner.next(75);  // return 4  ([75, 60, 70, 60] — absorbs 60, 70, 60; stops at 80)
spanner.next(85);  // return 6  ([85, 75, 60, 70, 60, 80] — absorbs 75+60+70+60+80; stops at 100)
```

## 2. Key Intuition: Aggregating Spans on a Monotonic Decreasing Stack

Instead of scanning backward day-by-day (which would be $O(N^2)$ worst case):

Each entry on the stack stores a pair {price, span}, where span is how many consecutive prior days (including that day) had price <= price.

When next(price) arrives:

Initialize span = 1 (counting today itself).

While !st.empty() && st.top().first <= price:span += st.top().second; (all days absorbed by st.top() were also <= st.top().first <= price!)st.pop();

Push {price, span} and return span.

## 3. Detailed Step-by-Step Walkthrough

next(100): span = 1, push {100, 1} $\to$ return 1.next(80): 80 <= 100 (false), span = 1, push {80, 1} $\to$ return 1.next(60): span = 1, push {60, 1} $\to$ return 1.next(70): 70 >= 60 $\to$ pop {60, 1}, span becomes 1 + 1 = 2; push {70, 2} $\to$ return 2.next(75):75 >= 70 $\to$ pop {70, 2}, span becomes 1 + 2 = 3.75 >= 60 $\to$ pop {60, 1}, span becomes 3 + 1 = 4.75 < 80 $\to$ stop. Push {75, 4} $\to$ return 4.

## 4. C++ Solution ($O(1)$ Amortized per next Call, $O(N)$ Space)

```cpp
#include <stack>
#include <utility>
using namespace std;

class StockSpanner {
private:
    stack<pair<int, int>> st; // {price, span}

public:
    StockSpanner() {}

    int next(int price) {
        int span = 1;
        while (!st.empty() && st.top().first <= price) {
            span += st.top().second;
            st.pop();
        }
        st.push({price, span});
        return span;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(1)$ amortized per next() call ($O(N)$ total across $N$ calls) — each {price, span} pair is pushed once and popped at most once.

**Space Complexity:** $O(N)$ — at most $N$ entries stored in the stack.

## 6. Common Mistakes to Avoid

Using < instead of <= in st.top().first <= price: The problem defines span as days with price less than or equal to today's price.

## 7. Interview Follow-Ups & Q&A

**Q:** Why can we safely add st.top().second into span and pop it?

**A:** Because st.top() already represents st.top().second contiguous days immediately preceding today whose prices were all <= st.top().first, and since st.top().first <= price, all of those days are also <= price and will never be needed again once subsumed by a higher/equal price price later on the stack.
---
