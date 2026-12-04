---
title: "Q10: Payment Processing Gateway"
order: 2110
difficulty: Hard
tags: [lld, cpp, adapter-pattern, strategy-pattern, idempotency, circuit-breaker, payment]
subsection: "LLD - Messaging, Payments, and Observability"
---

# Q10: Payment Processing Gateway

A **Payment Processing Gateway** integrates third-party processors (`Stripe`, `PayPal`, `Razorpay`) via **Adapter Pattern**, selects/routes processors via **Strategy Pattern**, prevents duplicate charges via **Idempotency Keys**, and protects against cascading outages via a **Circuit Breaker** state machine.

---

## Part 1: Problem Framing & Design Kickoff

### 1. Problem Statement
Design a payment processing gateway integrating multiple 3rd-party processors (Stripe, PayPal, Razorpay) with idempotency guarantees, retry policies, and circuit breaking.

### 2. Basic Requirements
1. Integrate multiple payment providers (`Stripe`, `PayPal`, `Razorpay`) behind a unified `PaymentProcessorAdapter` interface (**Adapter Pattern**).
2. Route payment requests via a pluggable `RoutingStrategy` (**Strategy Pattern**).
3. Guarantee **idempotency** (`idempotencyKey`) so retrying the same payment request returns the original outcome without double-charging.
4. Model transaction states (`PENDING`, `SUCCEEDED`, `FAILED`, `AMBIGUOUS_TIMEOUT`).
5. Protect downstream providers with a **Circuit Breaker** (`CLOSED`, `OPEN`, `HALF_OPEN`) and bounded retries.

### 3. Suggested Classes

| Class | Responsibility |
| :--- | :--- |
| `PaymentRequest` | `idempotencyKey`, `orderId`, `amountCents`, `currency`, `preferredProvider` |
| `TransactionStatus` / `CircuitState` | Enums for payment outcomes and circuit breaker states |
| `PaymentProcessorAdapter` | Target interface (`charge(const PaymentRequest&)`) adapting 3rd-party SDKs |
| `StripeAdapter`, `PayPalAdapter`, `RazorpayAdapter` | Concrete adapters wrapping third-party payment clients |
| `CircuitBreaker` | Tracks failure counts/window and transitions `CLOSED -> OPEN -> HALF_OPEN -> CLOSED` |
| `RoutingStrategy` | Interface selecting the target `PaymentProcessorAdapter*` |
| `PaymentGateway` | Coordinates idempotency cache, circuit breaker, routing strategy, and retries |

### 4. Concepts from Your Roadmap
- **Adapter Pattern:** Adapts distinct third-party payment APIs to one `PaymentProcessorAdapter` contract.
- **Strategy Pattern:** Routes payments across providers dynamically without changing `PaymentGateway`.
- **Idempotency & Circuit Breaker:** Prevents double charges on retry and stops hammering failing gateways.

### 5. Your First Task (Before Coding)
1. If a client retries a payment with the *same* `idempotencyKey` after a network drop, what should `PaymentGateway` return?
2. How does a `CircuitBreaker` transition from `CLOSED` to `OPEN` and then test recovery in `HALF_OPEN`?
3. Why adapt third-party SDKs through `PaymentProcessorAdapter` instead of calling SDK methods directly in `PaymentGateway`?
4. What happens if a charge times out ambiguously (`AMBIGUOUS_TIMEOUT`)?

---

## Part 2: Architecture & Complete C++17 Implementation

### 1. Class & Resilience Design

```text
Client Retry (same idempotencyKey)
  └── PaymentGateway
        ├── 1. Check idempotencyStore[key] -> return cached result if already processed
        ├── 2. RoutingStrategy selects PaymentProcessorAdapter (Stripe / PayPal / Razorpay)
        ├── 3. CircuitBreaker (CLOSED / OPEN / HALF_OPEN) guards provider call + bounded retries
        └── 4. Store & return PaymentResult
```

### 2. Complete C++17 Implementation

```cpp
#include <iostream>
#include <memory>
#include <mutex>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

enum class TransactionStatus {
    PENDING,
    SUCCEEDED,
    FAILED,
    AMBIGUOUS_TIMEOUT
};

enum class CircuitState {
    CLOSED,
    OPEN,
    HALF_OPEN
};

struct PaymentRequest {
    string idempotencyKey;
    string orderId;
    long long amountCents;
    string currency;
    string preferredProvider; // e.g., "STRIPE", "PAYPAL", "RAZORPAY"
};

struct PaymentResult {
    string transactionId;
    string providerName;
    TransactionStatus status;
    string message;
};

// ---------- Adapter Pattern for 3rd-Party Gateways ----------

class PaymentProcessorAdapter {
public:
    virtual string providerName() const = 0;
    virtual PaymentResult charge(const PaymentRequest& req) = 0;
    virtual ~PaymentProcessorAdapter() = default;
};

// Simulated 3rd-party SDKs with incompatible signatures
class StripeSdk {
public:
    bool createPaymentIntent(long long cents, const string& curr, string& outIntentId) {
        if (cents <= 0) return false;
        outIntentId = "pi_stripe_" + to_string(cents);
        return true;
    }
};

class StripeAdapter : public PaymentProcessorAdapter {
private:
    StripeSdk sdk;

public:
    string providerName() const override { return "STRIPE"; }
    PaymentResult charge(const PaymentRequest& req) override {
        string intentId;
        if (sdk.createPaymentIntent(req.amountCents, req.currency, intentId)) {
            return PaymentResult{intentId, providerName(), TransactionStatus::SUCCEEDED, "Charged via Stripe"};
        }
        return PaymentResult{"", providerName(), TransactionStatus::FAILED, "Stripe charge failed"};
    }
};

class RazorpayAdapter : public PaymentProcessorAdapter {
private:
    bool simulateOutage;

public:
    explicit RazorpayAdapter(bool outage = false) : simulateOutage(outage) {}
    string providerName() const override { return "RAZORPAY"; }
    PaymentResult charge(const PaymentRequest& req) override {
        if (simulateOutage) {
            return PaymentResult{"", providerName(), TransactionStatus::AMBIGUOUS_TIMEOUT, "Razorpay timeout"};
        }
        return PaymentResult{"pay_rzp_" + req.orderId, providerName(), TransactionStatus::SUCCEEDED, "Charged via Razorpay"};
    }
};

// ---------- Circuit Breaker ----------

class CircuitBreaker {
private:
    CircuitState state = CircuitState::CLOSED;
    int consecutiveFailures = 0;
    const int failureThreshold;
    long long openedAtSec = 0;
    const long long cooldownSec;
    bool halfOpenProbeInFlight = false;

public:
    CircuitBreaker(int threshold = 2, long long cooldownSeconds = 30)
        : failureThreshold(threshold), cooldownSec(cooldownSeconds) {}

    bool allowRequest(long long nowSec) {
        if (state == CircuitState::CLOSED) {
            return true;
        }
        if (state == CircuitState::OPEN) {
            if (nowSec - openedAtSec >= cooldownSec) {
                state = CircuitState::HALF_OPEN;
                halfOpenProbeInFlight = true;
                return true;
            }
            return false;
        }
        // HALF_OPEN: allow limited probe
        if (!halfOpenProbeInFlight) {
            halfOpenProbeInFlight = true;
            return true;
        }
        return false;
    }

    void recordSuccess() {
        consecutiveFailures = 0;
        halfOpenProbeInFlight = false;
        state = CircuitState::CLOSED;
    }

    void recordFailure(long long nowSec) {
        halfOpenProbeInFlight = false;
        ++consecutiveFailures;
        if (consecutiveFailures >= failureThreshold) {
            state = CircuitState::OPEN;
            openedAtSec = nowSec;
        }
    }

    CircuitState getState() const { return state; }
};

// ---------- Strategy Pattern for Routing ----------

class RoutingStrategy {
public:
    virtual string selectProvider(const PaymentRequest& req,
                                const vector<string>& availableProviders) const = 0;
    virtual ~RoutingStrategy() = default;
};

class PreferredOrFirstRoutingStrategy : public RoutingStrategy {
public:
    string selectProvider(const PaymentRequest& req,
                          const vector<string>& availableProviders) const override {
        for (const auto& p : availableProviders) {
            if (p == req.preferredProvider) return p;
        }
        return availableProviders.empty() ? "" : availableProviders.front();
    }
};

// ---------- PaymentGateway ----------

class PaymentGateway {
private:
    unordered_map<string, unique_ptr<PaymentProcessorAdapter>> adapters;
    unordered_map<string, CircuitBreaker> breakers;
    unordered_map<string, PaymentResult> idempotencyCache;
    unique_ptr<RoutingStrategy> router;
    mutable mutex gwMutex;
    int maxRetries;

public:
    PaymentGateway(unique_ptr<RoutingStrategy> routing, int retries = 1)
        : router(move(routing)), maxRetries(max(0, retries)) {}

    void registerAdapter(unique_ptr<PaymentProcessorAdapter> adapter, int failureThreshold = 2, long long cooldownSec = 30) {
        lock_guard<mutex> lk(gwMutex);
        string name = adapter->providerName();
        breakers.emplace(name, CircuitBreaker(failureThreshold, cooldownSec));
        adapters[name] = move(adapter);
    }

    PaymentResult processPayment(const PaymentRequest& req, long long nowSec) {
        lock_guard<mutex> lk(gwMutex);

        // 1. Idempotency check
        auto idemIt = idempotencyCache.find(req.idempotencyKey);
        if (idemIt != idempotencyCache.end()) {
            cout << "[Idempotent Hit] Key=" << req.idempotencyKey
                 << " -> returning prior status (" << static_cast<int>(idemIt->second.status) << ")\n";
            return idemIt->second;
        }

        vector<string> names;
        for (const auto& [k, _] : adapters) names.push_back(k);

        string chosenName = router->selectProvider(req, names);
        if (chosenName.empty() || adapters.find(chosenName) == adapters.end()) {
            PaymentResult res{"", "", TransactionStatus::FAILED, "No payment provider available"};
            idempotencyCache[req.idempotencyKey] = res;
            return res;
        }

        CircuitBreaker& cb = breakers.at(chosenName);
        if (!cb.allowRequest(nowSec)) {
            cout << "[Circuit OPEN] Skipping " << chosenName << " for key=" << req.idempotencyKey << "\n";
            PaymentResult res{"", chosenName, TransactionStatus::FAILED, "Circuit open"};
            idempotencyCache[req.idempotencyKey] = res;
            return res;
        }

        PaymentProcessorAdapter* adapter = adapters.at(chosenName).get();
        PaymentResult lastResult{"", chosenName, TransactionStatus::FAILED, "Unknown error"};

        for (int attempt = 0; attempt <= maxRetries; ++attempt) {
            lastResult = adapter->charge(req);
            if (lastResult.status == TransactionStatus::SUCCEEDED) {
                cb.recordSuccess();
                break;
            }
            cb.recordFailure(nowSec);
        }

        idempotencyCache[req.idempotencyKey] = lastResult;
        cout << "[Gateway] Key=" << req.idempotencyKey << " via " << chosenName
             << " -> " << lastResult.message << "\n";
        return lastResult;
    }
};

// ---------- Demo ----------

int main() {
    PaymentGateway gw(make_unique<PreferredOrFirstRoutingStrategy>(), 0);
    gw.registerAdapter(make_unique<StripeAdapter>(), 2, 30);
    gw.registerAdapter(make_unique<RazorpayAdapter>(true /* outage */), 2, 30);

    PaymentRequest r1{"IDEM-1", "ORD-10", 50000, "INR", "STRIPE"};
    gw.processPayment(r1, 100);
    gw.processPayment(r1, 101); // Duplicate retry -> cached result, no double charge

    PaymentRequest r2{"IDEM-2", "ORD-11", 25000, "INR", "RAZORPAY"};
    PaymentRequest r3{"IDEM-3", "ORD-12", 30000, "INR", "RAZORPAY"};
    PaymentRequest r4{"IDEM-4", "ORD-13", 40000, "INR", "RAZORPAY"};

    gw.processPayment(r2, 102); // Failure 1 on Razorpay
    gw.processPayment(r3, 103); // Failure 2 -> opens Razorpay circuit
    gw.processPayment(r4, 104); // Rejected immediately because circuit is OPEN

    return 0;
}
```

**Output:**
```text
[Gateway] Key=IDEM-1 via STRIPE -> Charged via Stripe
[Idempotent Hit] Key=IDEM-1 -> returning prior status (1)
[Gateway] Key=IDEM-2 via RAZORPAY -> Razorpay timeout
[Gateway] Key=IDEM-3 via RAZORPAY -> Razorpay timeout
[Circuit OPEN] Skipping RAZORPAY for key=IDEM-4
[Gateway] Key=IDEM-4 via RAZORPAY -> Circuit open
```

---

## Part 3: Detailed Code Walkthrough & Pattern Analysis

### 1. Idempotency Cache Before Provider Call
Checking `idempotencyCache.find(req.idempotencyKey)` first guarantees that network retries with the same `idempotencyKey` never trigger a duplicate charge on the third-party gateway.

### 2. Circuit Breaker State Machine (`CLOSED` $\rightarrow$ `OPEN` $\rightarrow$ `HALF_OPEN`)
After `failureThreshold` consecutive failures, `CircuitBreaker` opens for `cooldownSec` seconds so failing downstream dependencies are not hammered, then lets a probe request through in `HALF_OPEN`.

### 3. Complexity Table
Let $P$ be registered providers:
- `processPayment()`: **$O(1)$** average idempotency lookup + $O(P)$ routing scan.

---

## Part 4: Revision Strategy & Interview Tips
- **Emphasize Ambiguous Timeouts:** Explain why `AMBIGUOUS_TIMEOUT` requires reconciliation/status polling rather than blindly assuming failure or success.
- **Show Adapter + Strategy Decoupling:** `PaymentProcessorAdapter` normalizes external SDKs; `RoutingStrategy` chooses which provider to call.

---

## Part 5: Important Follow-Up Questions (With Complete C++ Code to Add)

### Follow-Up 1: How do you handle processor timeout when charge status is ambiguous?
**Answer:** Mark the transaction `TransactionStatus::AMBIGUOUS_TIMEOUT` and run a background/on-demand reconciliation poller querying the provider's transaction lookup API by `orderId`/`idempotencyKey` before finalizing order fulfillment.

### Follow-Up 2: How do you prevent double-charging on client network retry?
**Answer:** Key every request by a unique `idempotencyKey`, store the resulting `PaymentResult` in `idempotencyCache`, and return the recorded result immediately on duplicate keys.

### Follow-Up 3: How do you route payments dynamically based on cost or success rates?
**Answer:** Implement a `CostOrHealthRoutingStrategy : public RoutingStrategy` that scores providers using fee rates and circuit-breaker/success metrics instead of static preference.

### Follow-Up 4: Should a `Circuit OPEN` fast-fail response be cached under the client's `idempotencyKey`?
**Answer:** Usually only cache terminal/in-flight results once a request starts executing; if a circuit is open, either route to a healthy fallback provider or let the client retry with the same `idempotencyKey` once healthy.

### Follow-Up 5: How do you add exponential backoff between retry attempts?
**Answer:** Sleep `baseDelayMs * (1 << attempt)` (with jitter) between retry attempts when `attempt < maxRetries`.

### Follow-Up 6: How do you support refunds through the same adapter abstraction?
**Answer:** Add `PaymentResult refund(const string& transactionId, long long amountCents)` to `PaymentProcessorAdapter`.

### Follow-Up 7: How do you make `PaymentGateway` safe across high-concurrency threads?
**Answer:** Guard shared maps (`idempotencyCache`, `breakers`) with a mutex or per-key locks so concurrent identical `idempotencyKey` requests don't race.

### Follow-Up 8: How do you add currency conversion before charging a preferred currency?
**Answer:** Inject a `CurrencyConverter` strategy/adapter to convert `amountCents` into the provider's supported settlement currency.
