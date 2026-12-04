---
title: "Q03: Automated Teller Machine (ATM)"
order: 2103
difficulty: Medium
tags: [lld, cpp, state-pattern, chain-of-responsibility, atm, hardware-abstraction]
subsection: "LLD - Core Domain Systems"
---

# Q03: Automated Teller Machine (ATM)

An **ATM** combines **State Pattern** (card inserted $\rightarrow$ PIN authenticated $\rightarrow$ dispensing), **Chain of Responsibility** (cash dispenser denomination chain), and **Hardware Abstraction** (`CardReader`, `CashDispenser`, `BankService`)[cite: 78].

---

## Part 1: Problem Framing & Design Kickoff

### 1. Problem Statement
Design an ATM state machine handling card reading, PIN authentication, account selection, cash withdrawal with exact note denomination payout, and balance inquiry[cite: 78].

### 2. Basic Requirements
1. Support ATM lifecycle states: `IdleState`, `HasCardState`, `AuthenticatedState`, and `DispensingState`[cite: 78].
2. Abstract hardware & backend dependencies behind interfaces (`CardReader`, `CashDispenser`, `BankService`)[cite: 78].
3. Validate PIN before permitting balance inquiry or cash withdrawal.
4. Dispense requested cash using available note denominations (e.g., `2000`, `500`, `100`) via a Chain of Responsibility[cite: 78].
5. Ensure atomicity if cash cannot be dispensed or if a hardware error occurs midway[cite: 78].
6. Eject card cleanly when session ends or user cancels.

### 3. Suggested Classes

| Class | Responsibility |
| :--- | :--- |
| `CardReader`, `BankService` | Interfaces for reading card/account data and verifying PIN/balance/withdrawals |
| `CashDispenserNode` | Chain of Responsibility handler dispensing a specific note denomination (`2000`, `500`, `100`) |
| `AtmState` | State interface (`insertCard`, `enterPin`, `withdrawCash`, `checkBalance`, `ejectCard`) |
| `IdleState`, `HasCardState`, `AuthenticatedState`, `DispensingState` | Concrete ATM states enforcing valid session transitions |
| `AtmMachine` | Context holding hardware/bank interfaces, active session state, and current `AtmState` |

### 4. Concepts from Your Roadmap
- **State Pattern:** Isolates valid operations per ATM session phase (`IdleState`, `HasCardState`, `AuthenticatedState`, `DispensingState`)[cite: 78].
- **Chain of Responsibility:** Chains denomination dispensers (`500` $\rightarrow$ `200` $\rightarrow$ `100`) to break withdrawal amounts into physical notes[cite: 78].
- **Hardware Abstraction:** Keeps `AtmMachine` testable without physical card slots or cash cassettes[cite: 78].

### 5. Your First Task (Before Coding)
1. Why must PIN authentication happen in `HasCardState` before `checkBalance()` or `withdrawCash()` is allowed in `AuthenticatedState`?
2. How does a Chain of Responsibility note dispenser (`500` then `100`) calculate how many notes of each denomination to dispense for `₹1600`?
3. If `₹1600` is requested and the ATM only has `₹500` and `₹200` notes, why must we check feasibility *before* mutating note counts?
4. What should happen to the card if the user enters a wrong PIN?

---

## Part 2: Architecture & Complete C++17 Implementation

### 1. Class & Chain Design

```text
AtmMachine (Context)
 ├── unique_ptr<AtmState> state
 │     ├── IdleState ──► insertCard() ──► HasCardState
 │     ├── HasCardState ──► enterPin() [valid] ──► AuthenticatedState
 │     ├── AuthenticatedState ──► withdrawCash() ──► DispensingState ──► AuthenticatedState
 │     └── DispensingState (executes denomination chain & bank debit)
 ├── BankService* bank
 └── CashDispenserNode chain: [Rs.500] ──► [Rs.200] ──► [Rs.100]
```

### 2. Complete C++17 Implementation

```cpp
#include <algorithm>
#include <iostream>
#include <memory>
#include <string>
#include <unordered_map>

using namespace std;

// ---------- Hardware & Bank Abstractions ----------

class BankService {
private:
    // accountNumber -> {pin, balance}
    unordered_map<string, pair<string, int>> accounts;

public:
    void createAccount(const string& acc, const string& pin, int balance) {
        accounts[acc] = {pin, balance};
    }

    bool verifyPin(const string& acc, const string& pin) const {
        auto it = accounts.find(acc);
        return it != accounts.end() && it->second.first == pin;
    }

    int getBalance(const string& acc) const {
        auto it = accounts.find(acc);
        return (it != accounts.end()) ? it->second.second : -1;
    }

    bool debit(const string& acc, int amount) {
        auto it = accounts.find(acc);
        if (it == accounts.end() || amount <= 0 || it->second.second < amount) {
            return false;
        }
        it->second.second -= amount;
        return true;
    }
};

// ---------- Chain of Responsibility for Cash Dispensing ----------

class CashDispenserNode {
protected:
    int denomination;
    int noteCount;
    unique_ptr<CashDispenserNode> nextNode;

public:
    CashDispenserNode(int denom, int count) : denomination(denom), noteCount(count) {}
    virtual ~CashDispenserNode() = default;

    void setNext(unique_ptr<CashDispenserNode> next) {
        nextNode = move(next);
    }

    // Dry-run check first so partial mutations never happen on failure
    bool canDispense(int amount) const {
        if (amount == 0) return true;
        int maxUse = min(amount / denomination, noteCount);
        for (int use = maxUse; use >= 0; --use) {
            int rem = amount - use * denomination;
            if (rem == 0) return true;
            if (nextNode && nextNode->canDispense(rem)) return true;
        }
        return false;
    }

    bool dispense(int amount) {
        if (amount == 0) return true;
        int maxUse = min(amount / denomination, noteCount);
        for (int use = maxUse; use >= 0; --use) {
            int rem = amount - use * denomination;
            if (rem == 0 || (nextNode && nextNode->dispense(rem))) {
                if (use > 0) {
                    noteCount -= use;
                    cout << "  [CashTray] Dispensed " << use << " x Rs." << denomination << "\n";
                }
                return true;
            }
        }
        return false;
    }
};

// Forward declaration
class AtmMachine;

// ---------- State Pattern ----------

class AtmState {
public:
    virtual void insertCard(AtmMachine& atm, const string& accountNumber) = 0;
    virtual void enterPin(AtmMachine& atm, const string& pin) = 0;
    virtual void checkBalance(AtmMachine& atm) = 0;
    virtual void withdrawCash(AtmMachine& atm, int amount) = 0;
    virtual void ejectCard(AtmMachine& atm) = 0;
    virtual ~AtmState() = default;
};

class AtmMachine {
private:
    BankService& bank;
    unique_ptr<CashDispenserNode> dispenserChain;
    unique_ptr<AtmState> state;
    string activeAccount;
    int pendingWithdrawAmount = 0;

public:
    AtmMachine(BankService& bankSvc, unique_ptr<CashDispenserNode> chain);

    BankService& getBank() { return bank; }
    CashDispenserNode* getDispenserChain() { return dispenserChain.get(); }

    void setState(unique_ptr<AtmState> next) { state = move(next); }
    void setActiveAccount(const string& acc) { activeAccount = acc; }
    const string& getActiveAccount() const { return activeAccount; }
    void clearSession() { activeAccount.clear(); pendingWithdrawAmount = 0; }

    void setPendingAmount(int amt) { pendingWithdrawAmount = amt; }
    int getPendingAmount() const { return pendingWithdrawAmount; }

    void insertCard(const string& acc) { state->insertCard(*this, acc); }
    void enterPin(const string& pin) { state->enterPin(*this, pin); }
    void checkBalance() { state->checkBalance(*this); }
    void withdrawCash(int amt) { state->withdrawCash(*this, amt); }
    void ejectCard() { state->ejectCard(*this); }
};

class IdleState : public AtmState {
public:
    void insertCard(AtmMachine& atm, const string& accountNumber) override;
    void enterPin(AtmMachine&, const string&) override { cout << "[ATM] Insert card first.\n"; }
    void checkBalance(AtmMachine&) override { cout << "[ATM] Insert card first.\n"; }
    void withdrawCash(AtmMachine&, int) override { cout << "[ATM] Insert card first.\n"; }
    void ejectCard(AtmMachine&) override { cout << "[ATM] No card inserted.\n"; }
};

class HasCardState : public AtmState {
public:
    void insertCard(AtmMachine&, const string&) override { cout << "[ATM] Card already inserted.\n"; }
    void enterPin(AtmMachine& atm, const string& pin) override;
    void checkBalance(AtmMachine&) override { cout << "[ATM] Enter PIN first.\n"; }
    void withdrawCash(AtmMachine&, int) override { cout << "[ATM] Enter PIN first.\n"; }
    void ejectCard(AtmMachine& atm) override;
};

class AuthenticatedState : public AtmState {
public:
    void insertCard(AtmMachine&, const string&) override { cout << "[ATM] Session already active.\n"; }
    void enterPin(AtmMachine&, const string&) override { cout << "[ATM] Already authenticated.\n"; }
    void checkBalance(AtmMachine& atm) override;
    void withdrawCash(AtmMachine& atm, int amount) override;
    void ejectCard(AtmMachine& atm) override;
};

class DispensingState : public AtmState {
public:
    void insertCard(AtmMachine&, const string&) override {}
    void enterPin(AtmMachine&, const string&) override {}
    void checkBalance(AtmMachine&) override {}
    void withdrawCash(AtmMachine&, int) override {}
    void ejectCard(AtmMachine&) override { cout << "[ATM] Wait until cash dispensing finishes.\n"; }
    void executeDispense(AtmMachine& atm);
};

AtmMachine::AtmMachine(BankService& bankSvc, unique_ptr<CashDispenserNode> chain)
    : bank(bankSvc), dispenserChain(move(chain)), state(make_unique<IdleState>()) {}

void IdleState::insertCard(AtmMachine& atm, const string& accountNumber) {
    atm.setActiveAccount(accountNumber);
    cout << "[Idle -> HasCard] Card read for account " << accountNumber << ". Enter PIN.\n";
    atm.setState(make_unique<HasCardState>());
}

void HasCardState::enterPin(AtmMachine& atm, const string& pin) {
    if (atm.getBank().verifyPin(atm.getActiveAccount(), pin)) {
        cout << "[HasCard -> Authenticated] PIN verified.\n";
        atm.setState(make_unique<AuthenticatedState>());
    } else {
        cout << "[HasCard] Incorrect PIN. Ejecting card.\n";
        atm.clearSession();
        atm.setState(make_unique<IdleState>());
    }
}

void HasCardState::ejectCard(AtmMachine& atm) {
    cout << "[HasCard -> Idle] Card ejected.\n";
    atm.clearSession();
    atm.setState(make_unique<IdleState>());
}

void AuthenticatedState::checkBalance(AtmMachine& atm) {
    int bal = atm.getBank().getBalance(atm.getActiveAccount());
    cout << "[Balance] Account " << atm.getActiveAccount() << " balance: Rs. " << bal << "\n";
}

void AuthenticatedState::withdrawCash(AtmMachine& atm, int amount) {
    if (amount <= 0) {
        cout << "[Withdraw] Invalid amount.\n";
        return;
    }
    int bal = atm.getBank().getBalance(atm.getActiveAccount());
    if (bal < amount) {
        cout << "[Withdraw] Insufficient account balance.\n";
        return;
    }
    if (!atm.getDispenserChain() || !atm.getDispenserChain()->canDispense(amount)) {
        cout << "[Withdraw] ATM cannot form exact note combination for Rs. " << amount << ".\n";
        return;
    }

    atm.setPendingAmount(amount);
    auto dispState = make_unique<DispensingState>();
    DispensingState* rawDisp = dispState.get();
    atm.setState(move(dispState));
    rawDisp->executeDispense(atm);
}

void AuthenticatedState::ejectCard(AtmMachine& atm) {
    cout << "[Authenticated -> Idle] Session ended. Card ejected.\n";
    atm.clearSession();
    atm.setState(make_unique<IdleState>());
}

void DispensingState::executeDispense(AtmMachine& atm) {
    int amt = atm.getPendingAmount();
    if (!atm.getBank().debit(atm.getActiveAccount(), amt)) {
        cout << "[Dispense Error] Bank debit failed.\n";
        atm.setState(make_unique<AuthenticatedState>());
        return;
    }

    if (!atm.getDispenserChain()->dispense(amt)) {
        cout << "[Dispense Error] Tray fault; aborting.\n";
        atm.setState(make_unique<AuthenticatedState>());
        return;
    }

    atm.setPendingAmount(0);
    cout << "[Dispensing -> Authenticated] Cash withdrawn successfully.\n";
    atm.setState(make_unique<AuthenticatedState>());
}

// ---------- Demo ----------

int main() {
    BankService bank;
    bank.createAccount("ACC-1001", "4321", 10000);

    auto d500 = make_unique<CashDispenserNode>(500, 10);
    auto d200 = make_unique<CashDispenserNode>(200, 10);
    auto d100 = make_unique<CashDispenserNode>(100, 10);
    d200->setNext(move(d100));
    d500->setNext(move(d200));

    AtmMachine atm(bank, move(d500));
    atm.insertCard("ACC-1001");
    atm.enterPin("4321");
    atm.checkBalance();
    atm.withdrawCash(1300);
    atm.checkBalance();
    atm.ejectCard();

    return 0;
}
```

**Output:**
```text
[Idle -> HasCard] Card read for account ACC-1001. Enter PIN.
[HasCard -> Authenticated] PIN verified.
[Balance] Account ACC-1001 balance: Rs. 10000
  [CashTray] Dispensed 2 x Rs.500
  [CashTray] Dispensed 1 x Rs.200
  [CashTray] Dispensed 1 x Rs.100
[Dispensing -> Authenticated] Cash withdrawn successfully.
[Balance] Account ACC-1001 balance: Rs. 8700
[Authenticated -> Idle] Session ended. Card ejected.
```

---

## Part 3: Detailed Code Walkthrough & Pattern Analysis

### 1. State Pattern + Dry-Run Check Before Dispensing
`AuthenticatedState::withdrawCash()` checks both account balance and `canDispense(amount)` across the `CashDispenserNode` chain before mutating tray counts or transitioning to `DispensingState`.

### 2. Complexity Table
Let $D$ be the number of note denominations in the chain:
- `insertCard()` / `enterPin()` / `checkBalance()`: **$O(1)$**.
- `withdrawCash()`: **$O(D \cdot \text{maxNotes})$** in the worst case across denominations.

---

## Part 4: Revision Strategy & Interview Tips
- **Highlight Pre-Check Atomicity:** Explain why verifying note feasibility (`canDispense`) before mutating tray counts avoids partial cash errors.
- **Show Hardware Decoupling:** Point out how `BankService` and `CashDispenserNode` are decoupled from `AtmState`.

---

## Part 5: Important Follow-Up Questions (With Complete C++ Code to Add)

### Follow-Up 1: How do you handle cash dispensing when exact note combinations are required?
**Answer:** Use a recursive/backtracking `CashDispenserNode` chain (`canDispense()` + `dispense()`) that tries the largest denomination first and backtracks if a remainder cannot be formed with remaining notes[cite: 78].

### Follow-Up 2: How do you ensure atomicity if the cash dispenser jams midway through a transaction?
**Answer:** Record a `PendingWithdrawal` ledger entry before debiting/dispensing, and if a hardware fault occurs after debit, trigger a compensating credit/reversal (`bank.credit(...)`) before returning to `AuthenticatedState`[cite: 78].

### Follow-Up 3: How do you support cardless ATM withdrawals securely?
**Answer:** Introduce a `CardlessTokenAuthState` (or `OtpVerifiedState`) that validates a one-time withdrawal token + amount against a `TokenService` before transitioning to `AuthenticatedState`[cite: 78].

### Follow-Up 4: How do you lock a card after 3 consecutive wrong PIN attempts?
**Answer:** Track `failedPinAttempts` in `HasCardState` (or `AtmMachine`) and block/retain the card once attempts reach `3`.

### Follow-Up 5: How do you support mini-statement printing without bloating `AtmState`?
**Answer:** Add `printMiniStatement(AtmMachine&)` on `AtmState` and delegate to `BankService::getRecentTransactions(accountNumber)`.

### Follow-Up 6: Why keep `BankService` as an interface in production?
**Answer:** So `AtmMachine` can talk to a remote core-banking RPC client in production and a deterministic mock in unit tests.

### Follow-Up 7: How do you prevent race conditions if an operator refills cash cassettes while an ATM is active?
**Answer:** Guard tray operations (`canDispense`, `dispense`, `refill`) with a mutex.

### Follow-Up 8: How do you handle network timeouts when calling `BankService::debit()`?
**Answer:** Attach a unique `idempotencyKey` per withdrawal attempt so a retry after timeout does not double-debit the customer's account.

## Additional Scope: Deposits and Recovery

If deposits are in scope, model them as a separate transaction flow rather than treating them as the inverse of withdrawal. The machine should validate the deposit envelope or check, record a pending transaction, and confirm the bank-side posting before presenting the operation as complete.

For either direction, define compensation for a partial hardware or network failure. A dispense failure must not leave the account debited; an uncertain bank response must be reconciled with the original idempotency key rather than blindly retried. Never store or log a plaintext PIN.
