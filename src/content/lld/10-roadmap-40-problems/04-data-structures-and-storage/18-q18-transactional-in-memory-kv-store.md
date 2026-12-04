---
title: "Q18: Transactional In-Memory KV Store"
order: 2118
difficulty: Hard
tags: [lld, cpp, transactions, kv-store, rollback, commit, concurrency]
subsection: "LLD - Data Structures and Storage"
---

# Q18: Transactional In-Memory KV Store

A **Transactional In-Memory KV Store** supports nested transactions (`BEGIN`, `COMMIT`, `ROLLBACK`) alongside `SET`, `GET`, and `UNSET` by maintaining a **committed base store** plus a **stack of transaction delta layers** where `COMMIT` merges the top delta into the parent/base layer and `ROLLBACK` discards the top delta cleanly.

---

## Part 1: Problem Framing & Design Kickoff

### 1. Problem Statement
Design an in-memory Key-Value store supporting nested transactions with BEGIN, COMMIT, ROLLBACK, and key-level operations (SET, GET, UNSET).

### 2. Basic Requirements
1. Support `set(key, val)`, `get(key)`, and `unset(key)` (deleting/tombstoning a key).
2. Support nested `begin()`, `commit()`, and `rollback()`.
3. `get(key)` resolves from the innermost active transaction layer outward to the committed store, honoring `UNSET` tombstones in active layers.
4. `rollback()` discards only the innermost transaction's changes without affecting outer transactions or committed state.
5. `commit()` merges the innermost transaction's changes into the next outer transaction (or directly into the committed store if at depth 1).

### 3. Suggested Classes

| Class | Responsibility |
| :--- | :--- |
| `DeltaEntry` | Represents a pending write in a transaction layer: either a new `string` value or an `UNSET` tombstone (`optional<string>`) |
| `TransactionLayer` | Stores `unordered_map<string, optional<string>>` changes for a single transaction scope |
| `TransactionalKvStore` | Maintains `committedStore` + `vector<TransactionLayer> txStack` and implements `begin`, `commit`, `rollback`, `set`, `get`, `unset` |

### 4. Concepts from Your Roadmap
- **Transaction Stack & Delta Buffers:** Each `begin()` pushes a delta layer; `rollback()` pops it in $O(1)$ without touching outer state.
- **Atomic Commit / Merge:** Merging top delta into parent/base keeps uncommitted writes isolated until committed.
- **Tombstone Semantics:** `nullopt` inside a delta layer represents `UNSET` so a deleted key doesn't fall through to an older outer/committed value.

### 5. Your First Task (Before Coding)
1. Suppose `"x" = "10"` is committed. We call `begin()`, `set("x", "20")`, `begin()`, `unset("x")`, `rollback()`. What should `get("x")` return?
2. What if after `unset("x")` in the inner transaction, we call `commit()` instead of `rollback()`?
3. What should `commit()` or `rollback()` do if called when no transaction is active (`txStack.empty()`)?
4. Why use `optional<string>` in a delta map instead of erasing the key from the delta map on `unset()`?

---

## Part 2: Architecture & Complete C++17 Implementation

### 1. Nested Transaction Stack Design

```text
get(key) searches top-down:
  txStack.back()  [Inner TX delta: key -> optional<string>]
       │ (if key not in top delta)
       ▼
  txStack[...]    [Outer TX delta: key -> optional<string>]
       │ (if key not in any active TX)
       ▼
  committedStore  [Base committed map: key -> string]
```

### 2. Complete C++17 Implementation

```cpp
#include <iostream>
#include <optional>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

class TransactionalKvStore {
private:
    using DeltaMap = unordered_map<string, optional<string>>; // nullopt == UNSET tombstone

    unordered_map<string, string> committed;
    vector<DeltaMap> txStack;

    void applyDeltaToTarget(const DeltaMap& delta, unordered_map<string, string>& target) {
        for (const auto& [k, optVal] : delta) {
            if (optVal.has_value()) {
                target[k] = *optVal;
            } else {
                target.erase(k);
            }
        }
    }

    void mergeDeltaIntoParent(const DeltaMap& child, DeltaMap& parent) {
        for (const auto& [k, optVal] : child) {
            parent[k] = optVal; // Overwrites or sets UNSET tombstone in parent delta
        }
    }

public:
    void begin() {
        txStack.emplace_back();
    }

    bool rollback() {
        if (txStack.empty()) {
            return false;
        }
        txStack.pop_back();
        return true;
    }

    bool commit() {
        if (txStack.empty()) {
            return false;
        }
        DeltaMap topDelta = move(txStack.back());
        txStack.pop_back();

        if (txStack.empty()) {
            applyDeltaToTarget(topDelta, committed);
        } else {
            mergeDeltaIntoParent(topDelta, txStack.back());
        }
        return true;
    }

    void set(const string& key, const string& value) {
        if (txStack.empty()) {
            committed[key] = value;
        } else {
            txStack.back()[key] = value;
        }
    }

    bool unset(const string& key) {
        if (txStack.empty()) {
            return committed.erase(key) > 0;
        }
        txStack.back()[key] = nullopt;
        return true;
    }

    optional<string> get(const string& key) const {
        for (auto it = txStack.rbegin(); it != txStack.rend(); ++it) {
            auto found = it->find(key);
            if (found != it->end()) {
                return found->second; // Either value or nullopt (unset in this tx)
            }
        }
        auto cIt = committed.find(key);
        if (cIt != committed.end()) {
            return cIt->second;
        }
        return nullopt;
    }
};

// ---------- Demo ----------

int main() {
    TransactionalKvStore kv;
    kv.set("env", "staging");
    cout << "Initial env: " << kv.get("env").value_or("<unset>") << "\n"; // staging

    kv.begin();
    kv.set("env", "prod");
    kv.begin();
    kv.unset("env");
    cout << "Inner tx after unset: " << kv.get("env").value_or("<unset>") << "\n"; // <unset>
    kv.rollback(); // Rolls back inner unset -> back to outer tx ("prod")
    cout << "After inner rollback: " << kv.get("env").value_or("<unset>") << "\n"; // prod
    kv.commit(); // Commits outer tx ("prod") to store
    cout << "After outer commit: " << kv.get("env").value_or("<unset>") << "\n"; // prod

    return 0;
}
```

**Output:**
```text
Initial env: staging
Inner tx after unset: <unset>
After inner rollback: prod
After outer commit: prod
```

---

## Part 3: Detailed Code Walkthrough & Pattern Analysis

### 1. Why `optional<string>` Solves `UNSET` Inside Nested Transactions
If you simply erased `key` from `txStack.back()` on `unset(key)`, `get(key)` would fall through to an outer transaction or `committed` and wrongly see the old value. Storing `nullopt` explicitly records that `key` was unset in that transaction scope.

### 2. Complexity Table
Let $D$ be the current transaction nesting depth:
- `begin()` / `rollback()`: **$O(1)$**.
- `set()` / `unset()`: **$O(1)$** average hash-map write.
- `get()`: **$O(D)$** worst-case lookup across active transaction stack frames plus $O(1)$ in `committed`.
- `commit()`: **$O(|topDelta|)$** to merge into parent delta or `committed`.

---

## Part 4: Revision Strategy & Interview Tips
- **Trace Nested `UNSET` + `ROLLBACK`:** Always walk through an example where a key is set in an outer transaction, unset in an inner one, and rolled back.
- **State No-Op Behavior:** Clarify what `commit()` or `rollback()` returns when `txStack` is empty.

---

## Part 5: Important Follow-Up Questions (With Complete C++ Code to Add)

### Follow-Up 1: How do you implement nested transactions where inner rollbacks don't abort outer ones?
**Answer:** Push a new `DeltaMap` onto `txStack` on each `begin()` and pop only `txStack.back()` on `rollback()`, leaving outer `DeltaMap` entries untouched.

### Follow-Up 2: How do you handle concurrent transactions accessing overlapping keys?
**Answer:** Guard per-connection/session transaction stacks with a mutex and either use key/store locking around commit or Optimistic Concurrency Control (version numbers per key validated at commit time).

### Follow-Up 3: How do you implement low-overhead snapshots for fast point-in-time reads?
**Answer:** Use immutable/copy-on-write shared value pointers (`std::shared_ptr<const string>`) so snapshot readers hold a consistent view without copying all string payloads.

### Follow-Up 4: How do you check how many nested transactions are currently open?
**Answer:** Expose `size_t transactionDepth() const { return txStack.size(); }`.

### Follow-Up 5: What happens if a key is set, unset, and set again within the same transaction?
**Answer:** Each write simply assigns `txStack.back()[key]` (`value` or `nullopt`), so the latest write in that layer wins cleanly.

### Follow-Up 6: How do you discard all active transactions at once?
**Answer:** Call `txStack.clear()` when aborting a session/connection.

### Follow-Up 7: Why move `topDelta` when popping during `commit()`?
**Answer:** `DeltaMap topDelta = move(txStack.back()); txStack.pop_back();` avoids copying the entire map before merging it into the parent or `committed`.

### Follow-Up 8: How do you add an atomic `compareAndSet(key, expected, desired)` operation?
**Answer:** Under lock, check `get(key) == expected`; if equal, call `set(key, desired)` and return `true`, else return `false`.
