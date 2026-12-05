---
title: Restore IP Addresses – LeetCode 93 (Medium)
order: 9
subsection: DSA
---

# Restore IP Addresses – LeetCode 93 (Medium)

* **LeetCode Link:** [LeetCode 93 – Restore IP Addresses](https://leetcode.com/problems/restore-ip-addresses/)
* **Section & Pattern:** Pattern 6 – Backtracking | Fixed-Segment Partitioning with Validity Guards
* **Difficulty:** Medium
* **Priority:** **P2 – Important**
* **Companies:** Amazon, Meta, Google, Microsoft, Apple, Bloomberg

---

## 1. Problem Statement
A **valid IP address** consists of **exactly four integers** (each integer is between `0` and `255`, **inclusive**) separated by single dots `'.'`, and **cannot have leading zeros** (except `"0"` itself).

* For example, `"0.1.2.201"` and `"192.168.1.1"` are **valid** IP addresses, whereas `"0.011.255.245"`, `"192.168.1.312"`, and `"192.168@1.1"` are **invalid** IP addresses.

Given a string `s` containing only digits, **return all possible valid IP addresses that can be formed by inserting dots into `s`**. You must **not** reorder or remove any digits in `s`. You may return the valid IP addresses in **any order**.

### Examples
* **Example 1:** `s = "25525511135"` $\rightarrow$ Output: **`["255.255.11.135", "255.255.111.35"]`**.
* **Example 2:** `s = "0000"` $\rightarrow$ Output: **`["0.0.0.0"]`**.
* **Example 3:** `s = "101023"` $\rightarrow$ Output: **`["1.0.10.23","1.0.102.3","10.1.0.23","10.10.2.3","101.0.2.3"]`**.

---

## 2. Key Intuition: Choose 1 to 3 Digits Per Segment Across 4 Segments

Every valid IPv4 address has **4 segments** and **consumes all `s.size()` characters**:
* Quick length prune: if `s.size() < 4 || s.size() > 12`, return `{}` immediately.
* In `dfs(startIdx, segmentCount)`:
  * If `segmentCount == 4`:
    * If `startIdx == static_cast<int>(s.size())`, join the 4 segments with `'.'` and push to `ans`.
    * Return.
  * If `startIdx >= static_cast<int>(s.size())`, return.
  * For `len = 1 .. 3`:
    * If `startIdx + len > static_cast<int>(s.size())`, `break`.
    * Extract `seg = s.substr(startIdx, len)`:
      * **Leading-zero check:** if `len > 1 && seg[0] == '0'`, **`break`** (longer segments starting with `'0'` are also invalid).
      * **Value check:** `int val = stoi(seg);` — if `val > 255`, **`break`**.
    * Choose `seg`, recurse `dfs(startIdx + len, segmentCount + 1)`, and unchoose.

---

## 3. Detailed Step-by-Step Walkthrough

Consider `s = "25525511135"`:
* Segment 1 (`start = 0`): `"2"`, `"25"`, `"255"`.
* Following `"255"` (`start = 3`): Segment 2 picks `"255"` (`start = 6`).
* Following `"255.255"` (`start = 6`):
  * Segment 3 picks `"11"` (`start = 8`) $\to$ Segment 4 picks `"135"` (`val = 135 <= 255`, `start = 11 == n`) $\to$ **`"255.255.11.135"`**.
  * Segment 3 picks `"111"` (`start = 9`) $\to$ Segment 4 picks `"35"` (`val = 35 <= 255`, `start = 11 == n`) $\to$ **`"255.255.111.35"`**.

---

## 4. C++ Solution ($O(1)$ Time — Bounded by $3^4 = 81$ Branches, $O(1)$ Space)

```cpp
#include <vector>
#include <string>
using namespace std;

class Solution {
private:
    void dfs(const string& s, int startIdx, int segCount,
             vector<string>& segments, vector<string>& ans) {
        int n = static_cast<int>(s.size());

        if (segCount == 4) {
            if (startIdx == n) {
                ans.push_back(segments[0] + "." + segments[1] + "." +
                              segments[2] + "." + segments[3]);
            }
            return;
        }

        if (startIdx >= n) {
            return;
        }

        // Remaining characters must fit within `(4 - segCount)` segments of at most 3 digits
        int remainingChars = n - startIdx;
        int remainingSegs = 4 - segCount;
        if (remainingChars < remainingSegs || remainingChars > remainingSegs * 3) {
            return;
        }

        for (int len = 1; len <= 3 && startIdx + len <= n; ++len) {
            string seg = s.substr(startIdx, len);
            if (len > 1 && seg[0] == '0') {
                break; // No leading zeros allowed except single digit '0'
            }
            int val = stoi(seg);
            if (val > 255) {
                break;
            }

            segments.push_back(move(seg));
            dfs(s, startIdx + len, segCount + 1, segments, ans);
            segments.pop_back();
        }
    }

public:
    vector<string> restoreIpAddresses(string s) {
        vector<string> ans;
        if (s.size() < 4 || s.size() > 12) {
            return ans;
        }

        vector<string> segments;
        segments.reserve(4);
        dfs(s, 0, 0, segments, ans);
        return ans;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(1)$ — because valid inputs have length 4 .. 12 and each of the 4 segments has at most 3 choices, there are at most $3^4 = 81$ candidate splits regardless of input size.

**Space Complexity:** $O(1)$ auxiliary space (at most 4 segments on the stack and at most 19 valid IPv4 strings).

## 6. Common Mistakes to Avoid

- **Allowing "01" or "00" as a multi-digit segment:** Any segment with len > 1 && seg[0] == '0' is invalid ("0" alone is valid)
- **Stopping early when segCount == 4 while startIdx < n:** Unused trailing digits make the IP address invalid.

## 7. Interview Follow-Ups & Q&A

**Q:** How would this generalize to IPv6 addresses?

**A:** Partition into 8 colon-separated hexadecimal segments of 1 .. 4 hex digits (0..9, a..f, A..

F), allowing leading zeros within a segment (up to 4 hex digits per group)

---

All requested sections from your cheat sheet (**Intervals**, **K-Way Merge**, **Bit Manipulation**, **Greedy**, and **Backtracking**) are now complete in `.md` format! Would you like to cover **Pattern 2: Prefix Sum** next as well, or move on to another topic?
