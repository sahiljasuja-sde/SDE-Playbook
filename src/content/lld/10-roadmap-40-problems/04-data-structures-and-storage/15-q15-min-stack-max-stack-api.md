---
title: "Q15: Min Stack / Max Stack API"
order: 2115
difficulty: Easy
tags: [lld, cpp, stack, invariants, data-structures, min-stack]
subsection: "LLD - Data Structures and Storage"
---

# Q15: Min Stack / Max Stack API

A **Min Stack** supports `push`, `pop`, `top`, and `getMin` in **$O(1)$** time. Storing `(value, runningMin)` pairs (or a run-length compressed min stack `(minVal, count)`) keeps logic crystal clear and bug-free while saving memory when minimums repeat.

---

## Part 1: Problem Framing & Design Kickoff

### 1. Problem Statement
Design a stack supporting push, pop, top, and retrieving minimum element getMin(), all in O(1) auxiliary time and minimal extra space complexity.

### 2. Basic Requirements
1. Support `push(int x)`, `pop()`, `top()`, and `getMin()` in **$O(1)$** time.
2. Throw/guard clearly if `pop()`, `top()`, or `getMin()` is called on an empty stack.
3. Optimize auxiliary space when the same minimum value is pushed multiple times using run-length counts `(minVal, count)`.
4. Also support `MaxStack` / `popMax()` via the follow-up extensions.

### 3. Suggested Classes

| Class | Responsibility |
| :--- | :--- |
| `MinStack` | Maintains `dataStack` (`vector<int>`) and compressed `minStack` (`vector<pair<int, int>>` of `{minValue, count}`) |

### 4. Concepts from Your Roadmap
- **Encapsulation & Invariants:** `minStack.back().first` always equals the minimum across all elements currently in `dataStack`.
- **Space Optimization:** Storing `(minVal, count)` avoids pushing duplicate minimum entries on every `push(x)` when `x > currentMin` or `x == currentMin`.

### 5. Your First Task (Before Coding)
1. Suppose we push `5`, `2`, `2`, `8`. What should `getMin()` return after each push and after popping `8` and the second `2`?
2. How does storing `(minValue, count)` save space when `2` is pushed three times in a row?
3. What happens if someone calls `getMin()` on an empty `MinStack`?
4. Why is `popMax()` harder than `getMin()` if you only have a single LIFO stack?

---

## Part 2: Architecture & Complete C++17 Implementation

### 1. Compressed Min Stack Invariant

```text
dataStack: [ 5,  2,  2,  8 ]   (top at back)
minStack:  [ (5,1), (2,2) ]    (top at back: current min = 2, active in 2 entries)
```

### 2. Complete C++17 Implementation

```cpp
#include <algorithm>
#include <iostream>
#include <stdexcept>
#include <utility>
#include <vector>

using namespace std;

class MinStack {
private:
    vector<int> dataStack;
    vector<pair<int, int>> minStack; // {minValue, count of elements sharing this min}

public:
    bool empty() const {
        return dataStack.empty();
    }

    void push(int x) {
        dataStack.push_back(x);
        if (minStack.empty()) {
            minStack.push_back({x, 1});
            return;
        }

        int curMin = minStack.back().first;
        if (x < curMin) {
            minStack.push_back({x, 1});
        } else if (x == curMin) {
            minStack.back().second += 1;
        } else {
            // x > curMin: minimum stays curMin, increment count for this pushed element
            minStack.back().second += 1;
        }
    }

    void pop() {
        if (dataStack.empty()) {
            throw underflow_error("MinStack::pop() on empty stack");
        }
        dataStack.pop_back();
        if (!minStack.empty()) {
            minStack.back().second -= 1;
            if (minStack.back().second <= 0) {
                minStack.pop_back();
            }
        }
    }

    int top() const {
        if (dataStack.empty()) {
            throw underflow_error("MinStack::top() on empty stack");
        }
        return dataStack.back();
    }

    int getMin() const {
        if (minStack.empty()) {
            throw underflow_error("MinStack::getMin() on empty stack");
        }
        return minStack.back().first;
    }
};

// ---------- Demo ----------

int main() {
    MinStack st;
    st.push(5);
    st.push(2);
    st.push(2);
    st.push(8);

    cout << "top: " << st.top() << ", min: " << st.getMin() << "\n"; // top=8, min=2
    st.pop();                                                         // pops 8
    st.pop();                                                         // pops second 2
    cout << "after 2 pops -> top: " << st.top() << ", min: " << st.getMin() << "\n"; // top=2, min=2
    st.pop();                                                         // pops first 2
    cout << "after 3rd pop -> top: " << st.top() << ", min: " << st.getMin() << "\n"; // top=5, min=5
    return 0;
}
```

**Output:**
```text
top: 8, min: 2
after 2 pops -> top: 2, min: 2
after 3rd pop -> top: 5, min: 5
```

---

## Part 3: Detailed Code Walkthrough & Pattern Analysis

### 1. Why Every `push` Increments `minStack.back().second`
Every element pushed onto `dataStack` reduces the remaining stack elements by 1 when eventually popped; tracking how many active elements correspond to the current `minStack.back().first` keeps `minStack` in exact lockstep with `dataStack` without integer-overflow pitfalls of difference encoding.

### 2. Complexity Table
- `push()`, `pop()`, `top()`, `getMin()`: **$O(1)$** worst-case time; **$O(N)$** total space across $N$ elements.

---

## Part 4: Revision Strategy & Interview Tips
- **Contrast Pair Stack vs. Compressed Stack:** Explain that storing `(val, minVal)` per element is super clean and avoids overflow, while `(minVal, count)` compresses repeated minimums.
- **Always Check Empty Stack Invariants:** Throw `std::underflow_error` on `pop()`, `top()`, or `getMin()` when empty.

---

## Part 5: Important Follow-Up Questions (With Complete C++ Code to Add)

### Follow-Up 1: How do you optimize space when duplicate minimum values are pushed repeatedly?
**Answer:** Store `(minVal, count)` tuples in `minStack` so consecutive entries sharing the same minimum increment `count` instead of allocating duplicate nodes.

### Follow-Up 2: How do you design `MaxStack` supporting `popMax()` efficiently?
**Answer:** Combine a doubly linked list (`std::list<int>`) with a `std::map<int, vector<list<int>::iterator>>` (or `std::set` / ordered map of iterators) so `peekMax()` and `popMax()` run in $O(\log N)$ while `push`/`pop`/`top` run in $O(1)$ or $O(\log N)$.

### Follow-Up 3: How do you ensure thread safety without locking the entire stack on reads?
**Answer:** Use `std::shared_mutex` with `std::shared_lock` for `top()` / `getMin()` and `std::unique_lock` for `push()` / `pop()`.

### Follow-Up 4: Why avoid difference-encoding (`2*x - min`) for arbitrary `int` values in C++?
**Answer:** `2 * x - min` can overflow signed 32-bit `int` (`INT_MAX` / `INT_MIN`), causing undefined behavior in C++.

### Follow-Up 5: How would you build a `MinMaxStack` returning both min and max in $O(1)$?
**Answer:** Store `{val, curMin, curMax}` per entry or maintain both a `minStack` and a `maxStack` alongside `dataStack`.

### Follow-Up 6: How do you template `MinStack<T>` for generic comparable types?
**Answer:** Template the class on `typename T` and use `std::less<T>` / `operator<`.

### Follow-Up 7: How do you verify `minStack` invariant in unit tests?
**Answer:** After every `push` or `pop`, assert `st.getMin()` equals the minimum element currently present in a reference vector.

### Follow-Up 8: How do you clear `MinStack`?
**Answer:** Call `dataStack.clear()` and `minStack.clear()`.
