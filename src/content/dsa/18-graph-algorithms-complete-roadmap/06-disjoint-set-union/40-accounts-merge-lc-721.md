---
title: "Accounts Merge – LeetCode 721 (Medium)"
order: 2440
difficulty: Medium
subsection: "Disjoint Set Union (Union-Find)"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Bloomberg, Uber]
leetcode: https://leetcode.com/problems/accounts-merge/
---
# Accounts Merge – LeetCode 721 (Medium)

* **LeetCode Link:** [LeetCode 721 – Accounts Merge](https://leetcode.com/problems/accounts-merge/)
* **Priority:** **P1 – Must Do** *(Essential interview pattern)*
* **Topic & Difficulty:** Disjoint Set Union on Strings / Equivalence Classes — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft, Bloomberg, Uber

---

## 1. Topic Explanation: Merging Equivalence Classes with DSU
Each entry `accounts[i]` has `accounts[i][0] = name` followed by one or more emails `accounts[i][1..]`. Two accounts belong to the **same person** if they share **at least one common email**.

Using **Disjoint Set Union** over account indices `0 .. n - 1` (or over email strings):
* Map each `email` to the first account index `accountIdx` that owns it using `unordered_map<string, int> emailToAccount`.
* If an `email` was already seen under `prevAccountIdx`, call `unite(prevAccountIdx, accountIdx)` so both accounts merge into the same connected component!
* Finally, group all unique emails belonging to each DSU root `rootAccount`, **sort** each email list lexicographically, and prepend `accounts[rootAccount][0]` (the account holder's name).

---

## 2. Problem Explanation
Given a list of `accounts` where each element `accounts[i]` is a list of strings, the first element `accounts[i][0]` is a `name`, and the rest of the elements are `emails` representing that account.

Now, we would like to merge these accounts. Two accounts definitely belong to the same person if there is some **common email** to both accounts. Note that even if two accounts have the same name, they may belong to different people as people could have the same name. A person can have any number of accounts initially, but all of their accounts definitely have the same name.

After merging the accounts, return the accounts in the following format: the first element of each account is the `name`, and the rest of the elements are emails **in sorted order** (ascending lexicographical / ASCII order). The accounts themselves can be returned in **any order**.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
accounts = [
  ["John","johnsmith@mail.com","john_newyork@mail.com"],
  ["John","johnsmith@mail.com","john00@mail.com"],
  ["Mary","mary@mail.com"],
  ["John","johnnybravo@mail.com"]
]
```
* Account `0` and Account `1` both contain `"johnsmith@mail.com"` $\rightarrow$ union Account `0` and Account `1`.
* Account `2` (`Mary`) is separate.
* Account `3` (`"johnnybravo@mail.com"`) shares no emails with Account `0`/`1`, so even though the name is `"John"`, Account `3` stays separate!
* Merged accounts (emails sorted):
  * `["John","john00@mail.com","john_newyork@mail.com","johnsmith@mail.com"]`
  * `["Mary","mary@mail.com"]`
  * `["John","johnnybravo@mail.com"]`

---

## 4. C++ Code Solution

```cpp
#include <vector>
#include <string>
#include <unordered_map>
#include <algorithm>
using namespace std;

class Solution {
public:
    int find(int x, vector<int>& parent) {
        if (parent[x] == x) return x;
        return parent[x] = find(parent[x], parent);
    }

    void unite(int a, int b, vector<int>& parent, vector<int>& rank) {
        int ra = find(a, parent);
        int rb = find(b, parent);
        if (ra == rb) return;
        if (rank[ra] < rank[rb]) swap(ra, rb);
        parent[rb] = ra;
        if (rank[ra] == rank[rb]) ++rank[ra];
    }

    vector<vector<string>> accountsMerge(vector<vector<string>>& accounts) {
        int n = static_cast<int>(accounts.size());
        vector<int> parent(n);
        vector<int> rank(n, 0);
        for (int i = 0; i < n; ++i) parent[i] = i;

        unordered_map<string, int> emailToAccount;
        for (int i = 0; i < n; ++i) {
            for (size_t j = 1; j < accounts[i].size(); ++j) {
                const string& email = accounts[i][j];
                if (emailToAccount.count(email)) {
                    unite(emailToAccount[email], i, parent, rank);
                } else {
                    emailToAccount[email] = i;
                }
            }
        }

        // Collect unique emails under each component's root account index
        unordered_map<int, vector<string>> rootToEmails;
        for (const auto& [email, accIdx] : emailToAccount) {
            int root = find(accIdx, parent);
            rootToEmails[root].push_back(email);
        }

        vector<vector<string>> result;
        result.reserve(rootToEmails.size());

        for (auto& [root, emails] : rootToEmails) {
            sort(emails.begin(), emails.end());
            vector<string> merged;
            merged.reserve(emails.size() + 1);
            merged.push_back(accounts[root][0]); // Name
            for (const string& em : emails) {
                merged.push_back(em);
            }
            result.push_back(move(merged));
        }

        return result;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **`for (size_t j = 1; j < accounts[i].size(); ++j)`:** Index `0` is the person's name; indices `1..end` are emails.
* **`emailToAccount` unioning:** If `email` has already appeared in another account `emailToAccount[email]`, calling `unite` links those two accounts so all their emails become part of one equivalence class.
* **Iterating over `emailToAccount` (not `accounts` directly):** Automatically deduplicates emails that appeared across multiple accounts before sorting!

---

## 6. Key Intuition & Complexity

### Key Intuition
* Shared emails act as bridge edges connecting accounts into equivalence classes (connected components); DSU merges overlapping accounts cleanly and lets us sort each component's unique emails once.

### Complexity Analysis
* **Time Complexity:** $O(K \log K)$ where $K$ is the total number of emails across all accounts (DSU operations take nearly $O(K \cdot \alpha(N))$, and sorting all emails across components takes at most $O(K \log K)$).
* **Space Complexity:** $O(K)$ for `emailToAccount`, `rootToEmails`, and the output structure.

---

## 7. Common Mistakes to Avoid
* **Merging two accounts just because they have the same `name`:** Two different people can share the name `"John"`; only shared **emails** prove they belong to the same account group.
* **Forgetting to sort the emails inside each merged account:** LeetCode requires emails in ascending sorted order.

---

## 8. Follow-Up Questions
1. **Why is sorting emails required in lexicographical order?** Standard string `sort` sorts by ASCII/lexicographical order as specified by the problem.
