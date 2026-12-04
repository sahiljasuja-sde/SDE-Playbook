---
title: Sliding Window Pattern Guide
order: 1
subsection: Pattern Guide
---

# Sliding Window: DSA Pattern Guide

## Recognition

Use a window when a problem concerns a contiguous range and the window state can be updated efficiently as endpoints move. Decide whether the size is fixed, whether the goal is longest or shortest, or whether the task counts valid ranges.

## Workflow

1. Define the window state: sum, frequency table, distinct count, or deque.
2. Expand `right` and add the entering element.
3. Move `left` until the invariant is restored (or while it remains valid for minimum length).
4. Update the answer at the correct point: maximum length, minimum length, or number of starts.
5. Check whether negative values invalidate the presumed monotonicity.

## Core C++17/20 templates

### Fixed-size frequency window

```cpp
#include <array>
#include <string>
using namespace std;

bool checkInclusion(const string& pattern, const string& text) {
    if (pattern.size() > text.size()) return false;
    array<int, 26> need{}, window{};
    const int k = static_cast<int>(pattern.size());
    for (int i = 0; i < k; ++i) {
        ++need[pattern[i] - 'a'];
        ++window[text[i] - 'a'];
    }
    if (need == window) return true;
    for (int right = k; right < static_cast<int>(text.size()); ++right) {
        ++window[text[right] - 'a'];
        --window[text[right - k] - 'a'];
        if (need == window) return true;
    }
    return false;
}
```

### Variable window: longest valid range

```cpp
#include <algorithm>
#include <string>
using namespace std;

int longestAtMostKDistinct(const string& s, int k) {
    int freq[256]{};
    int left = 0, distinct = 0, best = 0;
    for (int right = 0; right < static_cast<int>(s.size()); ++right) {
        const unsigned char in = static_cast<unsigned char>(s[right]);
        if (freq[in]++ == 0) ++distinct;
        while (distinct > k) {
            const unsigned char out = static_cast<unsigned char>(s[left++]);
            if (--freq[out] == 0) --distinct;
        }
        best = max(best, right - left + 1);
    }
    return best;
}
```

### Count exact K using atMost

```cpp
#include <unordered_map>
#include <vector>
using namespace std;

long long atMostKDistinct(const vector<int>& nums, int k) {
    if (k < 0) return 0;
    unordered_map<int, int> freq;
    int left = 0, distinct = 0;
    long long count = 0;
    for (int right = 0; right < static_cast<int>(nums.size()); ++right) {
        if (freq[nums[right]]++ == 0) ++distinct;
        while (distinct > k) {
            if (--freq[nums[left++]] == 0) --distinct;
        }
        count += right - left + 1;
    }
    return count;
}
```

## Implementation notes

- Guard `k < 0` in `atMost(k)`; this occurs in `exactly(K) - atMost(K - 1)` when `K` is zero.
- Use a monotonic deque for rolling minima/maxima.
- Use `long long` for subarray counts: `n * (n + 1) / 2` exceeds `int` for sufficiently large `n`.
- A sliding window over sums usually requires non-negative elements; with negatives, consider prefix sums and a monotonic deque.

## Complexity

When each element enters and leaves once, a window scan is `O(n)` time. Auxiliary space is `O(1)` for a fixed alphabet and `O(k)` or `O(n)` for general frequency maps/deques.
