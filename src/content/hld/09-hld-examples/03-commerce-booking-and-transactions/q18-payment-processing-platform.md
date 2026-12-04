---
title: "Q18: Design a Payment Processing Platform (Stripe / PayPal)"
order: 1318
subsection: "HLD Examples - Commerce, Booking, and Transactions"
tags: [hld, system-design, example, q18]
---

# Q18: Design a Payment Processing Platform (Stripe / PayPal) — Comprehensive SDE2 HLD Interview Guide

## 1. Problem Overview & Interview Positioning
A payment processing platform authorizes, captures, refunds, and settles financial transactions across payment methods, currencies, and third-party Payment Service Providers (PSPs) or card networks—guaranteeing **exactly-once financial side effects (idempotency)**, **zero money leakage (double-entry accounting)**, **resilient PSP routing/retries**, **webhook delivery**, and **daily financial reconciliation**.

In Tier-1 interviews (Stripe, Amazon, Google), Q18 is a high-bar correctness and reliability question: it tests **idempotency keys & atomic state machines**, **double-entry immutable ledger design**, **PSP timeouts/retries/failover without duplicate charges**, **at-least-once webhook dispatch**, and **settlement/reconciliation jobs**.

---

## 2. Clarifying Questions to Ask First
Before designing the ledger and PSP adapters, clarify payment semantics and compliance scope:
1. **Auth vs. Capture & Refunds:** Do we support two-step `authorize` + `capture`, single-step `charge`, partial/full `refunds`, and merchant `payouts`?
2. **Idempotency & Retries:** Must clients supply an `Idempotency-Key`, and what happens if a client retries with the *same* key and *different* parameters?
3. **Currencies & FX:** Are multi-currency charges and foreign-exchange (FX) conversions in scope?
4. **Compliance & Sensitive Data:** Are raw card numbers (PAN/CVV) tokenized via a PCI-DSS-compliant vault/PSP token so our core ledger only handles payment tokens/intents?
5. **Reconciliation Cadence:** How do we reconcile internal ledger entries against external bank/PSP settlement reports?

---

## 3. Capacity Estimation & Back-of-the-Envelope Math
Suppose a payment gateway processes `20M` payment API requests/day (`~231` avg TPS, `~1,500–3,000` peak TPS during flash sales/holidays):
- **Double-Entry Ledger Write Amplification:** A single successful payment transfer often writes **at least 2 balanced ledger entries** (debiting one account, crediting another—e.g., `customer_clearing` / `merchant_payable` / `platform_fee`), plus state/idempotency records—meaning `20M` payments/day generates `~60M–100M` ledger/audit rows/day (`~700–1,200` avg rows/sec).
- **Storage Growth:** At `~500 bytes` per ledger/audit record, `80M` rows/day $\approx 40\text{ GB/day}$ (`~14.6 TB/year` in a strongly consistent, auditable relational/NewSQL store with append-only history).

---

## 4. API Design & Data Model

### Core REST APIs
- **Create / Confirm Payment:** `POST /v1/payments`
  - Headers: `Idempotency-Key: <client-uuid>`
  - Request: `{"amount_minor": 4999, "currency": "USD", "payment_method_token": "pm_tok_99", "merchant_id": "m_12"}`
  - Response (`201 Created` / `200 OK` on replay): `{"payment_id": "pay_771", "status": "SUCCEEDED", "psp_ref": "psp_abc"}`.
- **Refund Payment:** `POST /v1/payments/{payment_id}/refunds` (`Idempotency-Key`, `{"amount_minor": 4999}`).

### Core Data Models
- **Idempotency Store (`idempotency_keys`):** `(merchant_id, idempotency_key)` (`PK`), `request_hash`, `state` (`IN_PROGRESS`, `COMPLETED`), `response_status`, `response_body`, `expires_at`.
- **Payments (`payments`):** `payment_id` (`PK`), `merchant_id`, `amount_minor`, `currency`, `status` (`INITIATED`, `AUTHORIZED`, `SUCCEEDED`, `FAILED`, `REFUNDED`), `psp_name`, `psp_txn_id`, `version`.
- **Double-Entry Ledger (`ledger_entries`):** `entry_id` (`PK`), `txn_id`, `account_id`, `direction` (`DEBIT` | `CREDIT`), `amount_minor`, `currency`, `created_at` (append-only; **never update or delete posted amounts**—correct via reversing/adjusting entries!).

---

## 5. High-Level Architecture & Real-World Engineering Examples

```text
[Merchant / Client] --(POST /v1/payments + Idempotency-Key)--> [API Gateway / Idempotency Layer]
                                                                       |
                                                                       v
                                                           [Payment Orchestrator]
                                                            |-- (1) Persist Intent & Ledger Txn (ACID)
                                                            |-- (2) Call PSP Adapter (timeout + retry)
                                                            +-- (3) Update Status + Outbox Event
                                                                       |
                                +--------------------------------------+--------------------------------------+
                                v                                                                             v
                     [Webhook Dispatcher]                                                         [Nightly Reconciliation Job]
                  (Signed retries to Merchant)                                                (Internal Ledger vs. PSP/Bank CSV)
```

### Real-World Examples & Industry Patterns
- **Double-Entry Accounting:** Every movement of money debits one account and credits another so the sum of debits equals the sum of credits across every balanced transaction—making missing or duplicated money immediately detectable.
- **Idempotency State Machine + Request Hash Check:** Before charging a PSP, persist the idempotency record (`IN_PROGRESS`); if a retry arrives while `IN_PROGRESS`, return `409 Conflict` / retry-after rather than double-charging; once `COMPLETED`, return the stored response (and reject mismatched payloads on the same key with `422/409`).

---

## 6. How to Answer Theoretically in an Interview (Model Script)
1. **Prioritize Financial Correctness Over Raw Throughput:** *"In payments, losing or duplicating money is worse than a brief retry—so I'll use a strongly consistent ACID database for payment state and a strict double-entry ledger."*
2. **Make Retries Safe End-to-End:** *"Every mutating request requires an `Idempotency-Key` persisted with its state and response, and PSP calls use idempotent references, bounded timeouts, and safe status-polling on ambiguous network errors."*
3. **Verify Against Reality via Webhooks & Reconciliation:** *"I'll deliver signed webhooks asynchronously with exponential backoff to merchants, and run scheduled reconciliation jobs comparing internal ledger entries against external PSP/bank settlement statements."*

---

## 7. Deep-Dive Follow-Up Topics & Detailed Explanations

### Follow-Up 1: How do you guarantee a user is never double-charged if their network drops during payment submission?
- Require an **`Idempotency-Key`** per logical payment attempt.
- Atomically insert `(merchant_id, idempotency_key, request_hash, status='IN_PROGRESS')` in the database before calling the external PSP.
- If the client times out and retries with the same `Idempotency-Key`, the server sees the existing record and either returns the cached response (if `COMPLETED`) or checks/resumes the existing payment intent without initiating a second charge.

### Follow-Up 2: What if the network times out *after* the PSP actually processed the charge?
Never assume a timeout means "not charged." Transition the payment to an intermediate/reconcilable state (e.g., `PROCESSING` / `UNKNOWN`), record the `psp_idempotency_ref`, and query/poll the PSP's transaction status API (or await PSP webhook/settlement) before deciding whether to retry or mark `SUCCEEDED`/`FAILED`.

### Follow-Up 3: How do you detect discrepancies between internal database ledgers and 3rd-party bank/PSP settlement files?
Run **asynchronous batch/scheduled reconciliation jobs** (e.g., daily settlement ingestion) that match internal `payment_id` / `psp_txn_id` and settled `amount_minor` / `currency` against bank or PSP settlement statements. Any missing record, status mismatch, fee difference, or amount delta is logged into a **reconciliation exception queue** for automated/ops investigation and adjusting ledger entries.

<!-- HLD_CODE_TAB -->

# Q18: C++17 LLD Implementation & Interview Follow-Ups — Payment Processing Platform

## 1. LLD Design Overview
This C++17 implementation models a core **Idempotent Payment Gateway, Double-Entry Ledger, Refund Engine & Settlement Reconciliation Checker** with:
- **Idempotency Key State Machine** (`IN_PROGRESS` / `COMPLETED`) with payload-hash mismatch detection.
- **Balanced Double-Entry Ledger** (`DEBIT` + `CREDIT` entries per charge and refund) with account balance calculation.
- **Reconciliation Engine** (`reconcileSettlement`) comparing internal succeeded/refunded net amounts against external PSP settlement records.

---

## 2. Complete C++17 Code (`payment_gateway_ledger_lld.cpp`)

```cpp
#include <cstdint>
#include <iostream>
#include <mutex>
#include <optional>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

enum class TxnStatus { IN_PROGRESS, SUCCEEDED, FAILED, REFUNDED };
enum class EntrySide { DEBIT, CREDIT };

struct LedgerEntry {
    string entryId;
    string txnId;
    string accountId;
    EntrySide side;
    int64_t amountMinor; // e.g. cents
};

struct PaymentRecord {
    string paymentId;
    string idempotencyKey;
    string payloadSig;
    string accountFrom;
    string accountTo;
    int64_t amountMinor;
    int64_t refundedMinor = 0;
    TxnStatus status = TxnStatus::IN_PROGRESS;
};

struct IdempotencySlot {
    string payloadSig;
    string paymentId;
    bool completed = false;
};

struct SettlementItem {
    string paymentId;
    int64_t settledAmountMinor;
};

class PaymentGatewayEngine {
private:
    mutable mutex mtx;
    uint64_t seq = 1000;

    unordered_map<string, IdempotencySlot> idemMap;
    unordered_map<string, PaymentRecord> payments;
    vector<LedgerEntry> ledger;
    unordered_map<string, int64_t> accountBalances;

    void postDoubleEntryLocked(const string& txnId, const string& debitAcc,
                               const string& creditAcc, int64_t amountMinor) {
        ledger.push_back(LedgerEntry{"le_" + to_string(++seq), txnId, debitAcc, EntrySide::DEBIT, amountMinor});
        ledger.push_back(LedgerEntry{"le_" + to_string(++seq), txnId, creditAcc, EntrySide::CREDIT, amountMinor});
        accountBalances[debitAcc] -= amountMinor;
        accountBalances[creditAcc] += amountMinor;
    }

public:
    // pspShouldSucceed simulates external PSP response
    PaymentRecord charge(const string& idemKey,
                         const string& accountFrom,
                         const string& accountTo,
                         int64_t amountMinor,
                         bool pspShouldSucceed = true) {
        if (amountMinor <= 0) {
            throw invalid_argument("amountMinor must be positive");
        }
        lock_guard<mutex> lk(mtx);
        string sig = accountFrom + "->" + accountTo + ":" + to_string(amountMinor);

        auto idIt = idemMap.find(idemKey);
        if (idIt != idemMap.end()) {
            if (idIt->second.payloadSig != sig) {
                throw runtime_error("Idempotency key reused with different payload");
            }
            if (idIt->second.completed) {
                return payments.at(idIt->second.paymentId);
            }
            // Still in progress; return current record state
            return payments.at(idIt->second.paymentId);
        }

        string pid = "pay_" + to_string(++seq);
        idemMap[idemKey] = IdempotencySlot{sig, pid, false};
        PaymentRecord rec{pid, idemKey, sig, accountFrom, accountTo, amountMinor, 0, TxnStatus::IN_PROGRESS};

        if (pspShouldSucceed) {
            postDoubleEntryLocked(pid, accountFrom, accountTo, amountMinor);
            rec.status = TxnStatus::SUCCEEDED;
        } else {
            rec.status = TxnStatus::FAILED;
        }

        payments[pid] = rec;
        idemMap[idemKey].completed = true;
        return rec;
    }

    bool refund(const string& paymentId, int64_t refundAmountMinor) {
        lock_guard<mutex> lk(mtx);
        auto it = payments.find(paymentId);
        if (it == payments.end() || refundAmountMinor <= 0) return false;
        PaymentRecord& p = it->second;
        if (p.status != TxnStatus::SUCCEEDED && p.status != TxnStatus::REFUNDED) return false;
        if (p.refundedMinor + refundAmountMinor > p.amountMinor) return false;

        // Reverse flow: credit back payer account, debit merchant account
        postDoubleEntryLocked(paymentId + "_ref_" + to_string(++seq),
                              p.accountTo, p.accountFrom, refundAmountMinor);
        p.refundedMinor += refundAmountMinor;
        if (p.refundedMinor == p.amountMinor) {
            p.status = TxnStatus::REFUNDED;
        }
        return true;
    }

    int64_t getBalance(const string& accountId) const {
        lock_guard<mutex> lk(mtx);
        auto it = accountBalances.find(accountId);
        return (it == accountBalances.end()) ? 0 : it->second;
    }

    // Returns list of paymentIds whose settled amount differs from internal net amount
    vector<string> reconcileSettlement(const vector<SettlementItem>& bankItems) const {
        lock_guard<mutex> lk(mtx);
        vector<string> mismatches;
        for (const auto& item : bankItems) {
            auto it = payments.find(item.paymentId);
            if (it == payments.end()) {
                mismatches.push_back(item.paymentId + ":MISSING_IN_LEDGER");
                continue;
            }
            int64_t expectedNet = (it->second.status == TxnStatus::FAILED)
                                      ? 0
                                      : (it->second.amountMinor - it->second.refundedMinor);
            if (expectedNet != item.settledAmountMinor) {
                mismatches.push_back(item.paymentId + ":AMOUNT_MISMATCH");
            }
        }
        return mismatches;
    }
};

int main() {
    PaymentGatewayEngine gw;

    // 1. Charge $50.00 (5000 cents) and retry with same idempotency key
    auto r1 = gw.charge("idem_100", "cust_wallet_1", "merchant_1", 5000, true);
    auto r1Retry = gw.charge("idem_100", "cust_wallet_1", "merchant_1", 5000, true);
    cout << "Payment=" << r1.paymentId << " (retry=" << r1Retry.paymentId << ")"
         << " | merchant_1 bal=" << gw.getBalance("merchant_1") << "\n";

    // 2. Partial refund of $20.00 (2000 cents) -> merchant net is 3000 cents
    gw.refund(r1.paymentId, 2000);
    cout << "After $20 refund -> merchant_1 bal=" << gw.getBalance("merchant_1") << "\n";

    // 3. Reconcile against bank file where pay_xxx shows 2500 instead of 3000
    auto diffs = gw.reconcileSettlement({SettlementItem{r1.paymentId, 2500}});
    cout << "Reconciliation mismatches count=" << diffs.size();
    for (const auto& d : diffs) cout << " [" << d << "]";
    cout << "\n";
    return 0;
}
```

---

## 3. Compile & Run
```bash
g++ -std=c++17 -pthread payment_gateway_ledger_lld.cpp -o payment_gateway_ledger_lld
./payment_gateway_ledger_lld
```

---

## 4. Code Walkthrough & Follow-Up Questions

### Code Walkthrough
- **`postDoubleEntryLocked`:** Every successful charge and refund appends two paired ledger entries (`DEBIT` and `CREDIT`) and updates both accounts' balances symmetrically, preserving a complete audit trail.
- **Payload Signature Validation (`payloadSig`):** Rejects reusing an existing `idempotencyKey` with a different transfer amount or accounts so callers can't accidentally mutate a request under the same key.

### Implementation-Focused Follow-Ups
1. **Why use integer minor units (`int64_t` cents/paise) instead of `double` for monetary amounts?**
   - Floating-point binary representations (`double`) introduce rounding inaccuracies (`0.1 + 0.2 != 0.3`), which are unacceptable in financial ledgers.
2. **In `refund`, why post an opposite `DEBIT`/`CREDIT` entry instead of deleting or editing the original charge ledger entries?**
   - Financial ledgers must remain append-only and auditable; reversing/adjusting entries preserve historical traceability for audits and dispute investigation.
3. **Why is `reconcileSettlement` essential even when `charge` and `refund` are atomic in our own database?**
   - External PSPs, card networks, or banks can experience settlement delays, partial batches, chargebacks, or FX/fee differences that only surface when comparing internal records against external settlement files.
