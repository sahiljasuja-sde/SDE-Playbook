---
title: Two Pointers Pattern Guide
order: 1
subsection: Pattern Guide
---

# Two Pointers: DSA Pattern Guide

## Recognition

Use two pointers when the input has an order or invariant that makes one candidate safely discardable after a comparison. Common forms are inward convergence, same-direction read/write, and Floyd's fast/slow traversal.

## Workflow

1. Choose the pointer layout: `left/right`, `slow/fast`, or low/middle/high.
2. Define what each pointer means and the invariant that holds before every iteration.
3. Show why the comparison determines which pointer can move without losing an answer.
4. Ensure every loop iteration makes progress and every dereference is guarded.
5. Test empty and minimal inputs, duplicates, and integer overflow.

## Core C++17/20 templates

### Opposite-direction convergence: 3Sum

```cpp
#include <algorithm>
#include <vector>
using namespace std;

vector<vector<int>> threeSum(vector<int>& nums) {
    sort(nums.begin(), nums.end());
    vector<vector<int>> result;
    const int n = static_cast<int>(nums.size());

    for (int i = 0; i + 2 < n; ++i) {
        if (i > 0 && nums[i] == nums[i - 1]) continue;
        int left = i + 1;
        int right = n - 1;
        while (left < right) {
            const long long sum = static_cast<long long>(nums[i])
                                + nums[left] + nums[right];
            if (sum == 0) {
                result.push_back({nums[i], nums[left], nums[right]});
                while (left < right && nums[left] == nums[left + 1]) ++left;
                while (left < right && nums[right] == nums[right - 1]) --right;
                ++left;
                --right;
            } else if (sum < 0) {
                ++left;
            } else {
                --right;
            }
        }
    }
    return result;
}
```

### Same-direction read/write: in-place compaction

```cpp
#include <vector>
using namespace std;

int removeDuplicates(vector<int>& nums) {
    if (nums.empty()) return 0;
    int write = 1;
    for (int read = 1; read < static_cast<int>(nums.size()); ++read) {
        if (nums[read] != nums[write - 1]) {
            nums[write++] = nums[read];
        }
    }
    return write;
}
```

### Fast and slow pointers: cycle detection

```cpp
struct ListNode {
    int val;
    ListNode* next;
};

bool hasCycle(ListNode* head) {
    ListNode* slow = head;
    ListNode* fast = head;
    while (fast != nullptr && fast->next != nullptr) {
        slow = slow->next;
        fast = fast->next->next;
        if (slow == fast) return true;
    }
    return false;
}
```

## Implementation notes

- Convert `size()` to a signed type before subtracting offsets or comparing against negative sentinels.
- Promote before adding multiple `int` values: `static_cast<long long>(a) + b + c`.
- In Floyd's algorithm, check `fast != nullptr && fast->next != nullptr` before advancing two steps.
- For a shortest-window problem, do not assume an ordinary sliding window works when negative values break monotonicity.

## Complexity

Converging scans, in-place compaction, and cycle detection are commonly `O(n)` time and `O(1)` auxiliary space. Fixing one index and scanning a pair, as in 3Sum, is `O(n^2)`; 4Sum is `O(n^3)`.
