---
title: "Q27: Design a Configuration & Feature Flags Service"
order: 1327
subsection: "HLD Examples - Infrastructure and Platform Services"
tags: [hld, system-design, example, q27]
---

# Q27: Design a Configuration & Feature Flags Service — Comprehensive SDE2 HLD Interview Guide

## 1. Problem Overview & Interview Positioning
A configuration and feature flags service lets engineers dynamically toggle features, run gradual percentage rollouts (`0% -> 5% -> 25% -> 100%`), target specific user segments/attributes, and tune runtime parameters **without redeploying application code**—delivering flag evaluations with **near-zero (`< 1–5 ms`) latency** and **high availability** even if the central control plane is temporarily unreachable.

In Tier-1 interviews, Q27 tests **local SDK caching + streaming/push/pull config updates vs. per-request remote RPC calls**, **deterministic percentage/segment bucketing (consistent hashing on `user_id` + `flag_key` + salt)**, **auditability, rollback speed & safe flag lifecycle**, and **fail-safe defaults when config updates fail**.

---

## 2. Clarifying Questions to Ask First
1. **Evaluation Latency & Offline Resilience:** Should client/service SDKs evaluate flags locally against a cached/streamed config snapshot (`< 1 ms`), or call a remote evaluation service per request?
2. **Targeting & Rollouts:** Do we support boolean flags, percentage rollouts, attribute/segment targeting (e.g., `country == IN`, `beta_user == true`), and multivariate/numeric configs?
3. **Propagation SLA:** How fast must a flag toggle or emergency kill-switch propagate to active services (`< 1–5s` via SSE/WebSocket/long-poll vs. polling)?
4. **Audit & Rollback:** Who can change flags (RBAC/approvals), and do we need an immutable audit log + instant rollback?

---

## 3. Capacity Estimation & Back-of-the-Envelope Math
Suppose a platform has `1,000` active feature flags/configs and `5,000` backend/edge service instances evaluating flags at `200,000` total evaluations/sec (`~17.2B` evaluations/day):
- **Local SDK Evaluation Advantage:** If every flag evaluation made a network RPC to a central flag service, `200,000` evals/sec would create a massive network bottleneck and single point of failure. Instead, **SDKs cache the compact flag ruleset locally** (typically a few hundred KB to a few MB for `1,000` flags) and receive incremental/versioned updates—making local flag evaluation **in-memory (`< 0.1 ms`)** with zero network hop per check!
- **Update Push Fan-Out:** Even with `5,000` connected SDK clients listening for config updates, flag writes are relatively rare (`tens to hundreds/day`, except during incident rollbacks)—so streaming/SSE/pub-sub fan-out to `5,000` clients is lightweight.

---

## 4. API Design & Data Model

### Admin / Control Plane & SDK Sync APIs
- **Create / Update Flag:** `PUT /v1/projects/{proj}/environments/{env}/flags/{flag_key}` (`{"enabled": true, "rollout_pct": 25, "rules": [{"attr": "tier", "op": "IN", "values": ["PRO"], "variant": "on"}], "default_variant": "off", "version": 14}`) $\rightarrow$ `200 OK` + audit entry.
- **Fetch / Stream Config Snapshot (SDK):** `GET /v1/sdk/config?etag={version}` (or SSE/WebSocket stream pushing `version` + delta/snapshot).

### Core Data Models
- **Flag Definition (`feature_flags`):** `(project_id, env, flag_key)` (`PK`), `version`, `enabled`, `rollout_pct` (`0..100`), `salt`, `targeting_rules_json`, `default_variant`, `updated_by`, `updated_at`.
- **Audit Log (`flag_audit_log`):** `audit_id` (`PK`), `flag_key`, `env`, `old_version`, `new_version`, `actor_id`, `diff_json`, `created_at`.

---

## 5. High-Level Architecture & Real-World Engineering Examples

```text
[Product / Eng UI & API] ---> [Flag Control Plane (RBAC + Versioning + Audit Log)]
                                       |
                        (Publish versioned config update)
                                       v
                        [Config Distribution / Edge CDN / SSE Stream]
                                       |
               +-----------------------+-----------------------+
               v                                               v
    [Service / Mobile SDK]                            [Service / Mobile SDK]
     - Local In-Memory Ruleset + Disk Fallback         - Local In-Memory Ruleset + Disk Fallback
     - Deterministic hash(salt + flag + user_id)         - Deterministic hash(salt + flag + user_id)
     - Evaluation in < 1ms (no RPC per check)          - Evaluation in < 1ms (no RPC per check)
```

### Real-World Examples & Industry Patterns
- **LaunchDarkly / Unleash / Flagsmith Pattern:** Push/stream versioned flag rulesets to SDKs and evaluate targeting + percentage rollouts **locally inside the SDK** using deterministic hashing so hot request paths stay fast and resilient even if control-plane servers restart.
- **Deterministic Bucketing (`hash(salt + flag_key + user_id) % 100`):** Hashing `user_id` together with `flag_key` and a per-flag `salt` ensures a user's experience is consistent for a given flag while avoiding correlated buckets across unrelated experiments/flags.

---

## 6. How to Answer Theoretically in an Interview (Model Script)
1. **Evaluate Locally via SDK Cache + Push Updates:** *"Rather than making a remote RPC on every flag check, I'll distribute versioned flag rulesets to SDKs via streaming/CDN and evaluate flags locally in memory with a safe fallback value if uninitialized."*
2. **Make Rollouts Deterministic & Non-Correlated:** *"I'll compute percentage rollouts deterministically by hashing `salt + flag_key + user_id` modulo 100 so a user gets a sticky bucket per flag without cross-flag bucket correlation."*
3. **Prioritize Safety, Auditing & Fast Kill-Switches:** *"Every flag change is versioned and recorded in an immutable audit log so bad rollouts can be rolled back or killed immediately."*

---

## 7. Deep-Dive Follow-Up Topics & Detailed Explanations

### Follow-Up 1: How do you ensure a user stays in the same rollout bucket consistently, and why include a `salt` or `flag_key` in the hash?
Compute `bucket = hash(salt + ":" + flag_key + ":" + user_id) % 100`. Because `user_id` and `flag_key` are deterministic, the same user gets the same bucket across page loads and retries. Including `flag_key` / `salt` ensures users aren't placed in the exact same `0..99` bucket across every single feature flag simultaneously (which could skew overlapping experiments).

### Follow-Up 2: What happens if the Flag Service or CDN goes down while a service is running?
Because the SDK caches the latest valid ruleset in memory (and optionally a last-known-good snapshot on disk/edge), local flag evaluation continues uninterrupted using the cached ruleset—and if a flag has never been loaded, the SDK returns a safe code-defined **default/fallback value** rather than crashing or throwing.

### Follow-Up 3: How do you prevent a buggy flag change from taking down production?
Require role-based access control (RBAC) / change validation on writes, support instant single-click rollback to a previous `version`, test gradual percentage ramps (`1% -> 10% -> 50% -> 100%`), and maintain a fast kill-switch path for disabling risky features immediately.

<!-- HLD_CODE_TAB -->

# Q27: C++17 LLD Implementation & Interview Follow-Ups — Configuration & Feature Flags Service

## 1. LLD Design Overview
This C++17 implementation models a core **Versioned Feature Flag Ruleset Store, Deterministic Bucketing & Local SDK Evaluator** with:
- **Versioned Flag Rules (`version`, `enabled`, `rolloutPct`, `salt`, `allowedUsers`, `blockedUsers`, `defaultVariant`)** with blocklist/allowlist evaluation before deterministic percentage bucketing.
- **Deterministic Bucket Hash (`bucket0to99`)** hashing `salt + "#" + flagKey + "#" + userId` into `[0, 99]`.
- **Safe Fallback Evaluation** returning a safe default when a flag is unknown or disabled.

---

## 2. Complete C++17 Code (`feature_flags_sdk_lld.cpp`)

```cpp
#include <algorithm>
#include <cstdint>
#include <iostream>
#include <mutex>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

using namespace std;

struct FlagRule {
    string flagKey;
    uint64_t version = 1;
    bool enabled = false;
    int rolloutPct = 0; // 0..100
    string salt = "s1";
    unordered_set<string> blockedUsers;
    unordered_set<string> allowlistUsers;
    string onVariant = "treatment";
    string offVariant = "control";
};

struct EvaluationResult {
    string flagKey;
    string variant;
    bool active;
    string reason; // BLOCKED, ALLOWLIST, DISABLED, ROLLOUT_IN, ROLLOUT_OUT, MISSING
};

class FeatureFlagEvaluator {
private:
    mutable mutex mtx;
    unordered_map<string, FlagRule> flagsByKey;

    static int computeBucket0To99(const string& salt, const string& flagKey, const string& userId) {
        string input = salt + "#" + flagKey + "#" + userId;
        uint64_t h = 14695981039346656037ULL;
        for (unsigned char c : input) {
            h ^= static_cast<uint64_t>(c);
            h *= 1099511628211ULL;
        }
        return static_cast<int>(h % 100ULL);
    }

public:
    // Applies flag rule if newer or equal version
    bool upsertFlag(const FlagRule& rule) {
        lock_guard<mutex> lk(mtx);
        auto it = flagsByKey.find(rule.flagKey);
        if (it != flagsByKey.end() && rule.version < it->second.version) {
            return false; // Reject stale out-of-order config update
        }
        FlagRule copy = rule;
        copy.rolloutPct = max(0, min(100, copy.rolloutPct));
        flagsByKey[rule.flagKey] = move(copy);
        return true;
    }

    EvaluationResult evaluate(const string& flagKey,
                              const string& userId,
                              const string& fallbackVariant = "control") const {
        lock_guard<mutex> lk(mtx);
        auto it = flagsByKey.find(flagKey);
        if (it == flagsByKey.end()) {
            return EvaluationResult{flagKey, fallbackVariant, false, "MISSING"};
        }

        const FlagRule& r = it->second;
        if (r.blockedUsers.count(userId)) {
            return EvaluationResult{flagKey, r.offVariant, false, "BLOCKED"};
        }
        if (!r.enabled) {
            return EvaluationResult{flagKey, r.offVariant, false, "DISABLED"};
        }
        if (r.allowlistUsers.count(userId)) {
            return EvaluationResult{flagKey, r.onVariant, true, "ALLOWLIST"};
        }

        int bucket = computeBucket0To99(r.salt, r.flagKey, userId);
        if (bucket < r.rolloutPct) {
            return EvaluationResult{flagKey, r.onVariant, true, "ROLLOUT_IN"};
        }
        return EvaluationResult{flagKey, r.offVariant, false, "ROLLOUT_OUT"};
    }
};

int main() {
    FeatureFlagEvaluator sdk;

    FlagRule checkoutFlag;
    checkoutFlag.flagKey = "new_checkout_flow";
    checkoutFlag.version = 2;
    checkoutFlag.enabled = true;
    checkoutFlag.rolloutPct = 25; // 25% rollout
    checkoutFlag.salt = "v2_salt";
    checkoutFlag.allowlistUsers.insert("vip_user_1");
    checkoutFlag.blockedUsers.insert("bad_actor_9");
    sdk.upsertFlag(checkoutFlag);

    // Stale version=1 update is ignored
    FlagRule staleRule = checkoutFlag;
    staleRule.version = 1;
    staleRule.enabled = false;
    bool staleApplied = sdk.upsertFlag(staleRule);
    cout << "Stale rule applied=" << staleApplied << "\n";

    int inCount = 0;
    for (int i = 1; i <= 200; ++i) {
        string uid = "user_" + to_string(i);
        auto ev = sdk.evaluate("new_checkout_flow", uid, "control");
        if (ev.active) ++inCount;
    }
    cout << "200 users at 25% rollout -> active=" << inCount << " (~50 expected)\n";

    auto vipEv = sdk.evaluate("new_checkout_flow", "vip_user_1", "control");
    auto blkEv = sdk.evaluate("new_checkout_flow", "bad_actor_9", "control");
    auto unkEv = sdk.evaluate("nonexistent_flag", "user_1", "safe_default");

    cout << "vip_user_1 -> " << vipEv.variant << " (" << vipEv.reason << ")\n";
    cout << "bad_actor_9 -> " << blkEv.variant << " (" << blkEv.reason << ")\n";
    cout << "unknown flag -> " << unkEv.variant << " (" << unkEv.reason << ")\n";
    return 0;
}
```

---

## 3. Compile & Run
```bash
g++ -std=c++17 -pthread feature_flags_sdk_lld.cpp -o feature_flags_sdk_lld
./feature_flags_sdk_lld
```

---

## 4. Code Walkthrough & Follow-Up Questions

### Code Walkthrough
- **Version Guard in `upsertFlag`:** Drops incoming rules with `rule.version < it->second.version` so out-of-order streaming updates don't regress a newer flag configuration.
- **Precedence Order in `evaluate`:** Checks `blockedUsers` first, then `enabled`, then `allowlistUsers`, and finally falls back to deterministic `rolloutPct` bucketing.

### Implementation-Focused Follow-Ups
1. **Why check `blockedUsers` before `allowlistUsers`?**
   - Safety/block rules should take precedence over explicit allowlists so a blocked/abusive account doesn't bypass a safety restriction.
2. **What happens if `rolloutPct` increases from `25%` to `50%`?**
   - Because `bucket` in `[0, 99]` is deterministic for `(salt, flagKey, userId)`, every user who was already in `[0, 24]` stays in `[0, 49]` (sticky experience), while an additional ~25% of users newly enter `[25, 49]`.
3. **Why accept a `fallbackVariant` parameter in `evaluate()`?**
   - Ensures callers always have a safe default if a flag key isn't present yet in a local snapshot or environment.
