---
title: Smallest Sufficient Team
order: 1102
difficulty: Hard
leetcode: https://leetcode.com/problems/smallest-sufficient-team/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, bitmask]
subsection: "Dynamic Programming - Bitmask, Digit, and Advanced DP"
---

# LeetCode 1125 — Smallest Sufficient Team

**LeetCode:** [Smallest Sufficient Team](https://leetcode.com/problems/smallest-sufficient-team/)

## Problem

In a project, you have a list of required skills `req_skills`, and a list of people. The $i$-th person `people[i]` contains a list of skills that the person has. Consider a sufficient team: a set of people such that for every required skill in `req_skills`, there is at least one person in the team who has that skill. We can represent these teams by the index of each person. Return *any sufficient team of the smallest possible size, represented by the index of each person*.

**Example:**
```text
Input:  req_skills = {"java", "nodejs", "reactjs"},
        people = {{"java"}, {"nodejs"}, {"nodejs", "reactjs"}}
Output: {0, 2}
Explanation: Person 0 ("java") and Person 2 ("nodejs", "reactjs") cover all 3 required skills.
```

---

## Optimal Approach: Bitmask Set-Cover DP with 64-Bit Team Encoding ($O(P \cdot 2^S)$)

### 1. Core Intuition

With `S = req_skills.size() <= 16` skills and `P = people.size() <= 60` candidates:
1. Map each required skill to a bit index `0 .. S - 1` and encode each person `p` as a skill bitmask `personMask[p]`.
2. Because `P <= 60 < 64`, represent an **entire team of people** inside a single `uint64_t` integer (`dp[skillMask]`), initialized to `UINT64_MAX` (64 bits set) for unreachable skill sets and `dp[0] = 0` (0 people for 0 skills)!
3. For each person `p` (`pm = personMask[p]`) and each reachable `skillMask`:
   - `nextMask = skillMask | pm`.
   - If `__builtin_popcountll(dp[skillMask]) + 1 < __builtin_popcountll(dp[nextMask])`, update `dp[nextMask] = dp[skillMask] | (1ULL << p)`.
4. Unpack the set bit indices of `dp[(1 << S) - 1]` to return the smallest team.

### 2. Optimal C++ Solution

```cpp
#include <cstdint>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> smallestSufficientTeam(vector<string>& req_skills, vector<vector<string>>& people) {
        int numSkills = static_cast<int>(req_skills.size());
        unordered_map<string, int> skillBit;
        skillBit.reserve(numSkills);
        for (int i = 0; i < numSkills; ++i) {
            skillBit[req_skills[i]] = i;
        }

        int numPeople = static_cast<int>(people.size());
        vector<int> personMask(numPeople, 0);
        for (int p = 0; p < numPeople; ++p) {
            for (const string& s : people[p]) {
                auto it = skillBit.find(s);
                if (it != skillBit.end()) {
                    personMask[p] |= (1 << it->second);
                }
            }
        }

        int totalMasks = 1 << numSkills;
        // dp[skillMask] stores the minimum team as a 64-bit bitmask of person indices
        vector<uint64_t> dp(totalMasks, UINT64_MAX);
        dp[0] = 0;

        for (int p = 0; p < numPeople; ++p) {
            int pm = personMask[p];
            if (pm == 0) {
                continue;
            }
            for (int mask = 0; mask < totalMasks; ++mask) {
                if (dp[mask] == UINT64_MAX) {
                    continue;
                }
                int nextMask = mask | pm;
                if (nextMask == mask) {
                    continue;
                }
                if (__builtin_popcountll(dp[mask]) + 1 < __builtin_popcountll(dp[nextMask])) {
                    dp[nextMask] = dp[mask] | (1ULL << p);
                }
            }
        }

        uint64_t bestTeamMask = dp[totalMasks - 1];
        vector<int> result;
        for (int p = 0; p < numPeople; ++p) {
            if (bestTeamMask & (1ULL << p)) {
                result.push_back(p);
            }
        }

        return result;
    }
};
```

### 3. Detailed Dry Run

**Input:** `req_skills = {"java", "nodejs", "reactjs"}` (`numSkills = 3`, `totalMasks = 8`), `people = {{"java"}, {"nodejs"}, {"nodejs", "reactjs"}}`

- `personMask = {001_2 (1), 010_2 (2), 110_2 (6)}`.
- Init: `dp[0] = 0ULL`, `dp[1..7] = UINT64_MAX`.
- `p = 0 (pm = 1)`: `dp[1] = 1ULL << 0 = 0b001` (size 1).
- `p = 1 (pm = 2)`: `dp[2] = 0b010` (size 1), `dp[3] = 0b011` (size 2).
- `p = 2 (pm = 6)`:
  - `mask = 0`: `dp[6] = 0b100` (size 1).
  - `mask = 1`: `nextMask = 1 | 6 = 7` $\rightarrow$ `dp[7] = 0b001 | 0b100 = 0b101` (size 2).
- Unpack `dp[7] = 0b101` $\rightarrow$ `{0, 2}`.

**Final Output:** `{0, 2}`

### 4. Why This Works

Encoding the chosen team directly as a `uint64_t` bitmask eliminates parent-pointer tables and vector allocations inside the inner DP loop, using hardware `POPCNT` (`__builtin_popcountll`) for $O(1)$ team-size comparisons.

### 5. Important Edge Cases & Follow-Ups

- **Person with no required skills (`pm == 0`):** Skipped immediately in $O(1)$.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(P \cdot 2^S)$ | Evaluates $2^S$ skill masks for each of the $P$ candidates ($S \le 16, P \le 60$). |
| **Space** | $O(2^S)$ | Single `vector<uint64_t>` of size $2^S$ (versus $O(P \cdot 2^S)$ if storing `vector<int>` per state). |

> **Interview Pattern:** Dual-Bitmask Set Cover DP (`skillMask` as DP index, `uint64_t` `teamMask` as DP value compared via `__builtin_popcountll`).
