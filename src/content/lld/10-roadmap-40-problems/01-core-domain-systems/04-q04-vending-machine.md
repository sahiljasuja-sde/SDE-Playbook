---
title: "Q04: Vending Machine"
order: 2104
difficulty: Easy
tags: [lld, cpp, state-pattern, inventory-management, vending-machine]
subsection: "LLD - Core Domain Systems"
---

# Q04: Vending Machine

A **Vending Machine** demonstrates the **State Pattern**, bounded inventory per slot, refund/cancellation transitions, and change calculation[cite: 78].

---

## Part 1: Problem Framing & Design Kickoff

### 1. Problem Statement
Design a vending machine that manages item inventory in slots, accepts various coin/cash denominations, dispenses selected items, and returns correct change[cite: 78].

### 2. Basic Requirements
1. Model `NoCoinState`, `HasCoinState`, `SoldState`, and `DispensedState` (or clean state transitions across selection, dispensing, and refund)[cite: 78].
2. Manage product slots with item name, price, and quantity[cite: 78].
3. Accept coin/cash denominations and track deposited balance.
4. Support cancelling mid-transaction after inserting money with a full refund[cite: 78].
5. Dispense the item, decrement stock, and calculate change[cite: 78].
6. Support payment providers (`Coin/Cash` and pluggable `PaymentProvider` such as card/UPI)[cite: 78].

### 3. Suggested Classes

| Class | Responsibility |
| :--- | :--- |
| `Item` | Product name and unit price |
| `Slot` | Shelf slot holding code, `Item`, and remaining quantity |
| `PaymentProvider` | Interface for card/digital payment authorization alongside cash/coins |
| `MachineState` | State interface (`insertMoney`, `selectSlot`, `dispenseItem`, `refund`) |
| `NoCoinState`, `HasCoinState`, `SoldState`, `DispensedState` | Concrete vending machine states |
| `VendingMachine` | Context owning slots, balance, active state, and payment provider |

### 4. Concepts from Your Roadmap
- **State Pattern:** Cleanly separates behavior across `NoCoinState`, `HasCoinState`, `SoldState`, and `DispensedState`[cite: 78].
- **Inventory Management:** `Slot` encapsulates stock checks and decrements[cite: 78].
- **Greedy / Change Logic:** Computes change denominations from available coin tray counts[cite: 78].

### 5. Your First Task (Before Coding)
1. How do `NoCoinState`, `HasCoinState`, `SoldState`, and `DispensedState` hand off control during a purchase?
2. What happens if a user presses cancel while in `HasCoinState`?
3. How do you compute change when coin denominations (`10`, `5`, `2`, `1`) have limited counts?
4. How do you add card payment without rewriting `NoCoinState` and `HasCoinState`?

---

## Part 2: Architecture & Complete C++17 Implementation

### 1. Class & State Design

```text
[NoCoinState] ──(insertMoney)──► [HasCoinState] ──(selectSlot)──► [SoldState] ──► [DispensedState] ──► [NoCoinState]
      ▲                                 │
      └───────────(refund / cancel)─────┘
```

### 2. Complete C++17 Implementation

```cpp
#include <algorithm>
#include <iostream>
#include <map>
#include <memory>
#include <string>
#include <unordered_map>

using namespace std;

struct Item {
    string name;
    int price;
};

class Slot {
private:
    string code;
    Item item;
    int quantity;

public:
    Slot(string slotCode, Item it, int qty)
        : code(move(slotCode)), item(move(it)), quantity(max(0, qty)) {}

    const string& getCode() const { return code; }
    const Item& getItem() const { return item; }
    int getQuantity() const { return quantity; }
    bool isInStock() const { return quantity > 0; }

    bool takeOne() {
        if (quantity <= 0) return false;
        --quantity;
        return true;
    }

    void addStock(int qty) {
        if (qty > 0) quantity += qty;
    }
};

class PaymentProvider {
public:
    virtual bool authorize(int amount) = 0;
    virtual ~PaymentProvider() = default;
};

class CardPaymentProvider : public PaymentProvider {
public:
    bool authorize(int amount) override {
        cout << "[Card] Authorized Rs. " << amount << "\n";
        return amount > 0;
    }
};

class VendingMachine;

class MachineState {
public:
    virtual void insertMoney(VendingMachine& vm, int amount) = 0;
    virtual void selectSlot(VendingMachine& vm, const string& code) = 0;
    virtual void refund(VendingMachine& vm) = 0;
    virtual void dispenseItem(VendingMachine& vm) = 0;
    virtual string stateName() const = 0;
    virtual ~MachineState() = default;
};

class VendingMachine {
private:
    unordered_map<string, Slot> slots;
    map<int, int, greater<int>> coinTray; // denomination -> count
    unique_ptr<MachineState> state;
    unique_ptr<PaymentProvider> cardProvider;
    int balance = 0;
    string selectedSlot;

public:
    VendingMachine();

    void addSlot(const string& code, const string& name, int price, int qty) {
        slots.emplace(code, Slot(code, Item{name, price}, qty));
    }

    void addCoins(int denom, int count) {
        coinTray[denom] += count;
    }

    void setState(unique_ptr<MachineState> next) { state = move(next); }
    const string& getStateName() const { return state->stateName(); }

    void addBalance(int amt) { balance += amt; }
    int getBalance() const { return balance; }
    void clearBalance() { balance = 0; }

    void setSelectedSlot(const string& code) { selectedSlot = code; }
    const string& getSelectedSlot() const { return selectedSlot; }
    void clearSelectedSlot() { selectedSlot.clear(); }

    Slot* getSlot(const string& code) {
        auto it = slots.find(code);
        return (it != slots.end()) ? &it->second : nullptr;
    }

    void returnChange(int changeAmount) {
        if (changeAmount <= 0) return;
        int rem = changeAmount;
        for (auto& [denom, cnt] : coinTray) {
            int take = min(rem / denom, cnt);
            if (take > 0) {
                cnt -= take;
                rem -= take * denom;
                cout << "  [Change] " << take << " x Rs." << denom << "\n";
            }
        }
        if (rem > 0) {
            cout << "  [Change Warning] Unreturned exact change remainder: Rs. " << rem << "\n";
        }
    }

    void insertMoney(int amt) { state->insertMoney(*this, amt); }
    void selectSlot(const string& code) { state->selectSlot(*this, code); }
    void refund() { state->refund(*this); }
    void dispenseItem() { state->dispenseItem(*this); }
};

class NoCoinState : public MachineState {
public:
    void insertMoney(VendingMachine& vm, int amount) override;
    void selectSlot(VendingMachine&, const string&) override { cout << "[NoCoin] Insert money first.\n"; }
    void refund(VendingMachine&) override { cout << "[NoCoin] Nothing to refund.\n"; }
    void dispenseItem(VendingMachine&) override { cout << "[NoCoin] Select an item first.\n"; }
    string stateName() const override { return "NO_COIN"; }
};

class HasCoinState : public MachineState {
public:
    void insertMoney(VendingMachine& vm, int amount) override;
    void selectSlot(VendingMachine& vm, const string& code) override;
    void refund(VendingMachine& vm) override;
    void dispenseItem(VendingMachine&) override { cout << "[HasCoin] Confirm selection first.\n"; }
    string stateName() const override { return "HAS_COIN"; }
};

class SoldState : public MachineState {
public:
    void insertMoney(VendingMachine&, int) override { cout << "[Sold] Item already selected.\n"; }
    void selectSlot(VendingMachine&, const string&) override { cout << "[Sold] Selection locked.\n"; }
    void refund(VendingMachine&) override { cout << "[Sold] Cannot refund after item sold.\n"; }
    void dispenseItem(VendingMachine& vm) override;
    string stateName() const override { return "SOLD"; }
};

class DispensedState : public MachineState {
public:
    void insertMoney(VendingMachine&, int) override {}
    void selectSlot(VendingMachine&, const string&) override {}
    void refund(VendingMachine&, int) {}
    void refund(VendingMachine&) override {}
    void dispenseItem(VendingMachine&) override {}
    string stateName() const override { return "DISPENSED"; }
    void finishDispense(VendingMachine& vm);
};

VendingMachine::VendingMachine()
    : state(make_unique<NoCoinState>()), cardProvider(make_unique<CardPaymentProvider>()) {}

void NoCoinState::insertMoney(VendingMachine& vm, int amount) {
    if (amount <= 0) return;
    vm.addBalance(amount);
    cout << "[NoCoin -> HasCoin] Inserted Rs. " << amount << " (Balance: Rs. " << vm.getBalance() << ")\n";
    vm.setState(make_unique<HasCoinState>());
}

void HasCoinState::insertMoney(VendingMachine& vm, int amount) {
    if (amount <= 0) return;
    vm.addBalance(amount);
    cout << "[HasCoin] Added Rs. " << amount << " (Balance: Rs. " << vm.getBalance() << ")\n";
}

void HasCoinState::selectSlot(VendingMachine& vm, const string& code) {
    Slot* s = vm.getSlot(code);
    if (!s || !s->isInStock()) {
        cout << "[HasCoin] Slot " << code << " unavailable or empty.\n";
        return;
    }
    if (vm.getBalance() < s->getItem().price) {
        cout << "[HasCoin] Need Rs. " << s->getItem().price << ", have Rs. " << vm.getBalance() << ".\n";
        return;
    }
    vm.setSelectedSlot(code);
    cout << "[HasCoin -> Sold] Selected " << s->getItem().name << "\n";
    vm.setState(make_unique<SoldState>());
}

void HasCoinState::refund(VendingMachine& vm) {
    int bal = vm.getBalance();
    vm.clearBalance();
    vm.clearSelectedSlot();
    cout << "[HasCoin -> NoCoin] Refunded Rs. " << bal << "\n";
    vm.setState(make_unique<NoCoinState>());
}

void SoldState::dispenseItem(VendingMachine& vm) {
    Slot* s = vm.getSlot(vm.getSelectedSlot());
    if (!s || !s->takeOne()) {
        vm.setState(make_unique<NoCoinState>());
        return;
    }
    int change = vm.getBalance() - s->getItem().price;
    cout << "[Sold -> Dispensed] Dispensing " << s->getItem().name << "\n";
    vm.returnChange(change);

    auto disp = make_unique<DispensedState>();
    DispensedState* rawDisp = disp.get();
    vm.setState(move(disp));
    rawDisp->finishDispense(vm);
}

void DispensedState::finishDispense(VendingMachine& vm) {
    vm.clearBalance();
    vm.clearSelectedSlot();
    cout << "[Dispensed -> NoCoin] Ready for next customer.\n";
    vm.setState(make_unique<NoCoinState>());
}

// ---------- Demo ----------

int main() {
    VendingMachine vm;
    vm.addSlot("S1", "Cola", 25, 3);
    vm.addCoins(10, 5);
    vm.addCoins(5, 5);
    vm.addCoins(1, 10);

    vm.insertMoney(20);
    vm.refund();

    vm.insertMoney(50);
    vm.selectSlot("S1");
    vm.dispenseItem();

    return 0;
}
```

**Output:**
```text
[NoCoin -> HasCoin] Inserted Rs. 20 (Balance: Rs. 20)
[HasCoin -> NoCoin] Refunded Rs. 20
[NoCoin -> HasCoin] Inserted Rs. 50 (Balance: Rs. 50)
[HasCoin -> Sold] Selected Cola
[Sold -> Dispensed] Dispensing Cola
  [Change] 2 x Rs.10
  [Change] 1 x Rs.5
[Dispensed -> NoCoin] Ready for next customer.
```

---

## Part 3: Detailed Code Walkthrough & Pattern Analysis

### 1. Explicit Lifecycle Through Four States
`NoCoinState` $\rightarrow$ `HasCoinState` $\rightarrow$ `SoldState` $\rightarrow$ `DispensedState` $\rightarrow$ `NoCoinState` separates waiting for money, accumulating money/selecting an item, locking the sale, and cleaning up the session[cite: 78].

### 2. Complexity Table
- `insertMoney()`, `selectSlot()`, `refund()`, `dispenseItem()`: **$O(1)$** average lookup and state transition (plus $O(D)$ coin denominations when returning change).

---

## Part 4: Revision Strategy & Interview Tips
- **Show Refund Safety:** Explain how `HasCoinState::refund()` resets both `balance` and `selectedSlot` before returning to `NoCoinState`.
- **Discuss Constrained Change:** Note when greedy denomination selection works vs. when coin combinations require backtracking/DP.

---

## Part 5: Important Follow-Up Questions (With Complete C++ Code to Add)

### Follow-Up 1: How do you calculate change using minimum coins when inventory of coins is limited?
**Answer:** Use backtracking/search over `(denomination, remainingCount)` (or DP for small exact amounts) when non-canonical denominations or depleted high-value coins make greedy suboptimal[cite: 78].

### Follow-Up 2: How do you handle a user cancelling the request midway after inserting money?
**Answer:** `HasCoinState::refund()` returns `balance`, clears `balance` and `selectedSlot`, and transitions back to `NoCoinState`[cite: 78].

### Follow-Up 3: How do you seamlessly add card payment support without redesigning the state machine?
**Answer:** Inject a `PaymentProvider` (`CardPaymentProvider` / `UpiPaymentProvider`) and authorize `item.price` before transitioning `HasCoinState -> SoldState`[cite: 78].

### Follow-Up 4: What if `coinTray` cannot make exact change for a customer who inserted a large note?
**Answer:** Check change feasibility before decrementing stock or taking money so the customer isn't shorted change.

### Follow-Up 5: How do you handle duplicate or invalid slot codes?
**Answer:** `getSlot(code)` returns `nullptr` for unknown slot codes, and `HasCoinState::selectSlot()` rejects it without mutating state.

### Follow-Up 6: How do you restock items cleanly?
**Answer:** Add `restockSlot(code, qty)` calling `Slot::addStock(qty)` while in `NoCoinState`.

### Follow-Up 7: Why store prices as integers instead of floating-point numbers?
**Answer:** Integer currency units avoid floating-point precision loss during balance accumulation and change subtraction.

### Follow-Up 8: How do you add thread safety for concurrent callers?
**Answer:** Guard `VendingMachine` public operations with `std::mutex` and `std::lock_guard<std::mutex>`.
