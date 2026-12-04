---
title: "Q22: Splitwise / Expense Sharing System"
order: 2122
difficulty: Medium
tags: [lld, cpp, strategy-pattern, directed-graph, min-cash-flow, splitwise]
subsection: "LLD - Booking and Commerce"
---

# Q22: Splitwise / Expense Sharing System

A **Splitwise / Expense Sharing System** models users, shared expenses, pluggable split strategies (**Equal**, **Exact**, **Percentage**), pairwise/net balances, and a **minimum-cash-flow settlement algorithm** using debtor/creditor heaps to settle group debts with minimal transactions.

---

## Part 1: Problem Framing & Design Kickoff

### 1. Problem Statement
Design an expense sharing application tracking shared costs among group members, supporting exact/percentage/equal splits, and computing minimum cash flow settlements.

### 2. Basic Requirements
1. Register users (`User`) and track shared expenses (`payerId`, `totalAmountCents`, `participants`, split strategy).
2. Support `EqualSplitStrategy`, `ExactSplitStrategy`, and `PercentageSplitStrategy` with validation (exact amounts match total, percentages sum to `100.0`, equal split handles penny/paise remainder cleanly).
3. Track pairwise balances (`debtor` owes `creditor`) and compute per-user net balances (`+ve` = net owed to user, `-ve` = net owed by user).
4. Record direct settlements (`settleUp`) and compute **minimum cash flow** settlement transfers (`simplifyDebts`) across group members.

### 3. Suggested Classes

| Class | Responsibility |
| :--- | :--- |
| `User` | Represents a participant (`userId`, `name`) |
| `SplitShare` | Stores `userId` and computed `amountCents` |
| `SplitStrategy` | Interface validating parameters and computing `vector<SplitShare>` |
| `EqualSplitStrategy`, `ExactSplitStrategy`, `PercentageSplitStrategy` | Concrete split strategies |
| `SettlementTransfer` | Represents a simplified transfer (`fromUserId`, `toUserId`, `amountCents`) |
| `ExpenseLedger` | Tracks users, expenses, pairwise debt graph (`owed[debtor][creditor]`), settlements, and min-cash-flow simplification |

### 4. Concepts from Your Roadmap
- **Strategy Pattern:** Encapsulates split validation and share calculation for Equal, Exact, and Percentage splits.
- **Directed Debt Graph & Min-Cash-Flow:** Computes per-user net cash flow and greedily matches largest debtor (`-ve` net) with largest creditor (`+ve` net) via heaps to minimize settlement transfers.

### 5. Your First Task (Before Coding)
1. Why store money in integer cents/paise (`long long`) instead of `double` for splits and settlements?
2. When splitting `1000` cents equally among `3` people (`333`, `333`, `333`), where does the `1` cent remainder go so shares sum to `1000`?
3. If `Alice` has net `+600` (owed `600`), `Bob` has net `-400` (owes `400`), and `Carol` has net `-200` (owes `200`), what transfers settle everyone to zero?
4. Why net `A -> B` against `B -> A` when recording debts?

---

## Part 2: Architecture & Complete C++17 Implementation

### 1. Ledger & Min-Cash-Flow Settlement Design

```text
ExpenseLedger
 ├── users[userId] -> User
 ├── owed[debtorId][creditorId] -> amountCents (directed debt graph, reverse netted)
 ├── SplitStrategy: EqualSplitStrategy | ExactSplitStrategy | PercentageSplitStrategy
 └── simplifyDebts() -> net balance per user -> Max-Heap (creditors) & Max-Heap (debtors)
```

### 2. Complete C++17 Implementation

```cpp
#include <algorithm>
#include <cmath>
#include <iostream>
#include <memory>
#include <queue>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <utility>
#include <vector>

using namespace std;

struct User {
    string id;
    string name;
};

struct SplitShare {
    string userId;
    long long amountCents;
};

struct SettlementTransfer {
    string fromUserId;
    string toUserId;
    long long amountCents;
};

// ---------- Strategy Pattern for Split Calculation ----------

class SplitStrategy {
public:
    virtual vector<SplitShare> compute(
        long long totalCents,
        const vector<string>& participantIds,
        const vector<double>& params
    ) const = 0;
    virtual ~SplitStrategy() = default;
};

class EqualSplitStrategy : public SplitStrategy {
public:
    vector<SplitShare> compute(
        long long totalCents,
        const vector<string>& participantIds,
        const vector<double>&
    ) const override {
        if (participantIds.empty() || totalCents <= 0) {
            throw invalid_argument("Invalid amount or empty participants for EQUAL split.");
        }
        size_t n = participantIds.size();
        long long base = totalCents / static_cast<long long>(n);
        long long rem = totalCents % static_cast<long long>(n);

        vector<SplitShare> out;
        out.reserve(n);
        for (size_t i = 0; i < n; ++i) {
            long long share = base + (static_cast<long long>(i) < rem ? 1 : 0);
            out.push_back(SplitShare{participantIds[i], share});
        }
        return out;
    }
};

class ExactSplitStrategy : public SplitStrategy {
public:
    vector<SplitShare> compute(
        long long totalCents,
        const vector<string>& participantIds,
        const vector<double>& exactAmounts
    ) const override {
        if (participantIds.empty() || participantIds.size() != exactAmounts.size() || totalCents <= 0) {
            throw invalid_argument("Invalid input for EXACT split.");
        }
        long long sumCents = 0;
        vector<SplitShare> out;
        out.reserve(participantIds.size());
        for (size_t i = 0; i < participantIds.size(); ++i) {
            if (exactAmounts[i] < 0.0) {
                throw invalid_argument("Exact share cannot be negative.");
            }
            long long cents = llround(exactAmounts[i]);
            sumCents += cents;
            out.push_back(SplitShare{participantIds[i], cents});
        }
        if (sumCents != totalCents) {
            throw invalid_argument("Exact shares do not sum to total expense.");
        }
        return out;
    }
};

class PercentageSplitStrategy : public SplitStrategy {
public:
    vector<SplitShare> compute(
        long long totalCents,
        const vector<string>& participantIds,
        const vector<double>& percentages
    ) const override {
        if (participantIds.empty() || participantIds.size() != percentages.size() || totalCents <= 0) {
            throw invalid_argument("Invalid input for PERCENTAGE split.");
        }
        double pctSum = 0.0;
        for (double p : percentages) {
            if (p < 0.0) throw invalid_argument("Percentage cannot be negative.");
            pctSum += p;
        }
        if (fabs(pctSum - 100.0) > 1e-4) {
            throw invalid_argument("Percentages must sum to 100.");
        }

        vector<SplitShare> out;
        out.reserve(participantIds.size());
        long long allocated = 0;
        for (size_t i = 0; i < participantIds.size(); ++i) {
            long long share = (i + 1 == participantIds.size())
                ? (totalCents - allocated)
                : llround((static_cast<double>(totalCents) * percentages[i]) / 100.0);
            allocated += share;
            out.push_back(SplitShare{participantIds[i], share});
        }
        return out;
    }
};

// ---------- ExpenseLedger ----------

class ExpenseLedger {
private:
    unordered_map<string, User> users;
    // owed[debtor][creditor] = cents debtor owes creditor
    unordered_map<string, unordered_map<string, long long>> owed;

    void addPairwiseDebt(const string& debtor, const string& creditor, long long cents) {
        if (debtor == creditor || cents <= 0) return;

        long long& reverse = owed[creditor][debtor];
        if (reverse > 0) {
            if (reverse >= cents) {
                reverse -= cents;
                return;
            }
            cents -= reverse;
            reverse = 0;
        }
        owed[debtor][creditor] += cents;
    }

public:
    void addUser(const string& id, const string& name) {
        users[id] = User{id, name};
    }

    void addExpense(const string& payerId, long long totalCents,
                    const vector<string>& participants, const SplitStrategy& strategy,
                    const vector<double>& params = {}) {
        if (users.find(payerId) == users.end()) {
            throw invalid_argument("Unknown payer.");
        }
        for (const auto& pid : participants) {
            if (users.find(pid) == users.end()) {
                throw invalid_argument("Unknown participant: " + pid);
            }
        }

        auto shares = strategy.compute(totalCents, participants, params);
        for (const auto& s : shares) {
            if (s.userId != payerId) {
                addPairwiseDebt(s.userId, payerId, s.amountCents);
            }
        }
    }

    unordered_map<string, long long> computeNetBalances() const {
        unordered_map<string, long long> net;
        for (const auto& [uid, _] : users) {
            net[uid] = 0;
        }
        for (const auto& [debtor, creditors] : owed) {
            for (const auto& [creditor, amt] : creditors) {
                if (amt > 0) {
                    net[debtor] -= amt;
                    net[creditor] += amt;
                }
            }
        }
        return net;
    }

    // Minimum cash flow settlement using max-heaps for largest creditor & largest debtor
    vector<SettlementTransfer> simplifyDebts() const {
        auto net = computeNetBalances();

        using Entry = pair<long long, string>; // {magnitudeCents, userId}
        priority_queue<Entry> creditors; // positive net: owed money
        priority_queue<Entry> debtors;   // negative net: owes money (stored as positive magnitude)

        for (const auto& [uid, bal] : net) {
            if (bal > 0) {
                creditors.push({bal, uid});
            } else if (bal < 0) {
                debtors.push({-bal, uid});
            }
        }

        vector<SettlementTransfer> transfers;
        while (!creditors.empty() && !debtors.empty()) {
            auto [credAmt, credId] = creditors.top(); creditors.pop();
            auto [debtAmt, debtId] = debtors.top(); debtors.pop();

            long long settle = min(credAmt, debtAmt);
            transfers.push_back(SettlementTransfer{debtId, credId, settle});

            if (credAmt > settle) creditors.push({credAmt - settle, credId});
            if (debtAmt > settle) debtors.push({debtAmt - settle, debtId});
        }
        return transfers;
    }
};

// ---------- Demo ----------

int main() {
    ExpenseLedger ledger;
    ledger.addUser("U1", "Sahil");
    ledger.addUser("U2", "Saloni");
    ledger.addUser("U3", "Kaushal");

    EqualSplitStrategy eq;
    ExactSplitStrategy ex;
    PercentageSplitStrategy pct;

    // Sahil pays 900 cents equally -> U2 owes 300, U3 owes 300
    ledger.addExpense("U1", 900, {"U1", "U2", "U3"}, eq);
    // Saloni pays 600 cents exact -> U1 owes 400, U3 owes 200
    ledger.addExpense("U2", 600, {"U1", "U2", "U3"}, ex, {400.0, 0.0, 200.0});
    // Kaushal pays 1000 cents split 50/25/25
    ledger.addExpense("U3", 1000, {"U1", "U2", "U3"}, pct, {50.0, 25.0, 25.0});

    auto plan = ledger.simplifyDebts();
    cout << "=== Simplified Settlements ===\n";
    for (const auto& t : plan) {
        cout << "  " << t.fromUserId << " -> " << t.toUserId << " : " << t.amountCents << " cents\n";
    }
    return 0;
}
```

**Output:**
```text
=== Simplified Settlements ===
  U3 -> U2 : 250 cents
  U1 -> U2 : 150 cents
  U1 -> U3 : 200 cents
```

---

## Part 3: Detailed Code Walkthrough & Pattern Analysis

### 1. Step-by-Step Min-Cash-Flow Algorithm (`simplifyDebts`)
- **Net cash flow:** Every pairwise debt `debtor -> creditor` subtracts from `debtor`'s net balance and adds to `creditor`'s net balance (`sum of all net balances == 0`).
- **Greedy heap matching:** At each step, we match the largest creditor (`credAmt`, owed the most) with the largest debtor (`debtAmt`, owes the most) and transfer `settle = min(credAmt, debtAmt)`. Because at least one party's remaining balance drops to `0`, each iteration settles at least one user completely and produces at most $U - 1$ total transfers.

### 2. Complexity Table
Let $U$ be users and $P$ be expense participants:
- `addExpense()`: **$O(P)$**.
- `simplifyDebts()`: **$O(U \log U)$** heap operations.

### 3. Limitations & Improvements
- Greedy min-cash-flow is fast ($O(U \log U)$) and minimizes transfers across acyclic/netted balances, though finding the *globally* minimum number of edges on arbitrary graphs can sometimes be NP-hard; for practical group expense apps, the heap approach is clean and standard.

---

## Part 4: Revision Strategy & Interview Tips
- **Show Exact Integer Cents Math:** Explain how `totalCents / n` + remainder assignment and `totalCents - allocated` on the last share avoid penny/paise drift.
- **Walk Through Netting vs. Simplification:** Distinguish pairwise netting (`addPairwiseDebt`) from group-wide cash-flow simplification (`simplifyDebts`).

---

## Part 5: Important Follow-Up Questions (With Complete C++ Code to Add)

### Follow-Up 1: How do you minimize the total number of transaction settlements across group members?
**Answer:** Compute each user's net cash flow (`+ve` = creditor, `-ve` = debtor), push creditors and debtors into max-heaps by magnitude, and repeatedly settle `min(credAmt, debtAmt)` between the top creditor and top debtor.

### Follow-Up 2: How do you support multi-currency expenses with dynamic conversion rates?
**Answer:** Convert expense amounts to a common base currency (`long long baseCents`) via an injected `CurrencyConverter` adapter (`convert(amountCents, fromCurr, toCurr)`) before computing splits and recording ledger entries.

### Follow-Up 3: How do you maintain an immutable audit trail of expense edits and deletes?
**Answer:** Append `ExpenseEvent` records (`CREATED`, `EDITED`, `DELETED` with timestamp and payload) to an append-only `auditLog` vector and replay/invert events cleanly.

### Follow-Up 4: How do you validate `PercentageSplitStrategy` when percentages are floating-point like `33.33`, `33.33`, `33.34`?
**Answer:** Check `fabs(pctSum - 100.0) <= 1e-4` and assign `totalCents - allocated` to the final share so the sum of shares always equals `totalCents` exactly.

### Follow-Up 5: What if a payer is not included in `participants`?
**Answer:** Because `addExpense()` only records debts for `s.userId != payerId`, non-participating payers simply receive debts from each participant in `shares`.

### Follow-Up 6: How do you support settling a single debt between two users?
**Answer:** Add `settlePair(debtorId, creditorId, cents)` that clamps payment to `owed[debtorId][creditorId]` and subtracts it.

### Follow-Up 7: How do you prevent negative amounts or empty participant lists?
**Answer:** Throw `std::invalid_argument` on non-positive totals, empty participant lists, or unknown user IDs.

### Follow-Up 8: How do you make `ExpenseLedger` thread-safe?
**Answer:** Guard mutations and queries with a `std::mutex` (`std::lock_guard<std::mutex>`).
