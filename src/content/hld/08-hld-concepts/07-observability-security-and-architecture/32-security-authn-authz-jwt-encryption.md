---
title: "Security & Authentication (AuthN/AuthZ, OAuth2/JWT, Encryption)"
order: 1132
subsection: "HLD Concepts - Observability, Security, and Architecture"
tags: [hld, system-design, topic-32]
---

# Security & Authentication (AuthN/AuthZ, OAuth2/JWT, Encryption) — Complete SDE2 Interview Guide

Security in distributed systems requires defending every boundary—client-to-edge, service-to-service, data-at-rest, and data-in-transit—while avoiding common token, session, and authorization bugs. At SDE2 level, you must clearly separate **AuthN vs. AuthZ**, explain **OAuth 2.0 vs. OIDC vs. JWT**, handle **token revocation/key rotation**, and compare **RBAC vs. ABAC**.

You should be able to explain:
- **Authentication (AuthN)** vs. **Authorization (AuthZ)** and **RBAC** vs. **ABAC** (plus **IDOR / BOLA** object-ownership checks)
- **OAuth 2.0** (delegated authorization) vs. **OpenID Connect (OIDC)** (identity layer) vs. **JWT** (`header.payload.signature`)
- **Access Token + Refresh Token** rotation, short TTLs, and **JWKS key rotation (`kid`)**
- **Encryption in Transit** (TLS 1.3 / mTLS) vs. **Encryption at Rest** (AES-256 + Envelope Encryption with KMS)
- Follow-up questions an interviewer might ask

---

## 1. AuthN, AuthZ, OAuth 2.0 & JWT Essentials

```text
Client                    Auth Server (IdP)             Resource API
  |-- (1) Login / PKCE ----->|                            |
  |<-- (2) Access + Refresh -|                            |
  |-- (3) GET /orders/99 (Authorization: Bearer JWT) ---->|
  |                            | (Verifies signature via  |
  |                            |  cached JWKS pubkey + exp) |
  |                            | (Checks ownerId == sub!)  |
  |<-- (4) 200 OK / 403 -------|                            |
```

- **OAuth 2.0:** Authorization framework letting a client access resources on a user's behalf via scoped tokens (`read:orders`, `write:payments`)—*not* originally an authentication protocol.
- **OIDC (OpenID Connect):** Thin identity layer built atop OAuth 2.0 issuing an **ID Token** (JWT proving *who* authenticated).
- **JWT (`alg.typ` header + claims payload + cryptographic signature):** Self-contained verifiable token. **Crucial rule:** Never put sensitive secrets in a JWT payload (Base64URL is *encoded*, not encrypted—anyone can decode it!), and always verify `iss`, `aud`, `exp`, and signature algorithm (`alg`—reject `"none"`).

---

## 2. Encryption in Transit & Envelope Encryption at Rest

1. **In Transit:** **TLS 1.3** externally; **mTLS (Mutual TLS)** internally inside service meshes/VPCs so both client and server cryptographically prove identity.
2. **At Rest & Envelope Encryption:** Storage volumes/databases encrypt data with **AES-256**. With **Envelope Encryption**, a fast **Data Encryption Key (DEK)** encrypts the data payload, while the DEK itself is encrypted by a **Key Encryption Key (KEK / Master Key)** stored inside a hardware-backed **KMS (Key Management Service)**. Rotating the KEK only re-encrypts small DEKs rather than terabytes of data!

---

## 3. SDE2 Interview Follow-Up Questions & Answers

**Q1. Why are JWT Access Tokens kept short-lived (e.g., 5–15 minutes) paired with longer-lived Refresh Tokens?**
Because stateless JWTs are self-contained, a backend validating a JWT signature locally doesn't immediately know if a user logged out or had permissions revoked until the token expires. Shortening Access Token TTL limits the window of compromise, while **Refresh Tokens** (stored securely in an `HttpOnly` cookie or secure storage, rotated on use with reuse detection) let sessions continue smoothly and can be revoked centrally at the auth server.

**Q2. What is BOLA / IDOR (Broken Object Level Authorization), and why doesn't JWT validation alone prevent it?**
A valid JWT proves `sub = "user_101"` is authenticated—it does *not* prove `"user_101"` is allowed to access `/api/v1/invoices/9876` (which belongs to `"user_202"`). Every resource endpoint must enforce **ownership/policy checks** (`invoice.ownerId == caller.userId`) on the target object.

**Q3. How do you rotate JWT signing keys without causing authentication errors for in-flight tokens?**
Include a **`kid` (Key ID)** header in every JWT and publish active public keys via a **JWKS (JSON Web Key Set)** endpoint. During rotation:
1. Publish the new public key (`kid: "key-2026-12"`) to JWKS while keeping `"key-2026-11"` available.
2. Switch signing to `"key-2026-12"`.
3. Once all tokens signed with `"key-2026-11"` have expired (`maxAccessTokenTtl + clockSkew`), retire `"key-2026-11"`.

**Q4. What is the difference between RBAC and ABAC?**
- **RBAC (Role-Based Access Control):** Grants permissions based on roles (`ADMIN`, `EDITOR`, `VIEWER`). Clean and intuitive, but can cause "role explosion" when permissions depend on context.
- **ABAC (Attribute-Based Access Control):** Evaluates policies dynamically over attributes of **Subject** (user dept/clearance), **Resource** (owner/classification), **Action**, and **Environment** (time/IP/device posture).

---

## 4. Quick Revision Sheet

| Concept | One-Line Summary |
| :--- | :--- |
| **AuthN vs. AuthZ** | Who you are (identity) vs. what you may access (permissions + ownership) |
| **JWT + Refresh Token** | Short-lived stateless access JWT + revocable rotated refresh token |
| **JWKS (`kid`) Rotation** | Publish new key first, sign with new key, retire old key after max TTL |
| **Envelope Encryption** | Data encrypted by DEK; DEK encrypted by KMS-managed KEK |

<!-- HLD_CODE_TAB -->

# C++ Token Validator with `kid` Key Rotation, Refresh Rotation & RBAC/Ownership AuthZ — SDE2 LLD Implementation

We'll implement a clean **Authentication & Authorization Guard** in C++17 demonstrating:
1. **Multi-Key Signing & Verification by `kid` (Key ID)** supporting zero-downtime signing-key rotation and expiration enforcement (`exp`)
2. **Refresh Token Rotation with Reuse Detection** (if an already-rotated refresh token is replayed, revoking the entire token family!)
3. **RBAC + Object-Ownership Authorization Check** preventing IDOR/BOLA cross-user access

---

## 1. Design

```text
AuthzAndTokenService
 ├── SigningKeys: kid -> {secret, active, expiresAtSec}
 ├── RefreshTokens: refreshId -> {userId, familyId, used, revoked}
 ├── verifyAccessToken(token, nowSec) -> verifies kid signature & exp
 └── authorizeOrderAccess(callerUserId, callerRole, orderOwnerId) -> checks role/ownership
```

---

## 2. Complete C++17 Code (`authn_authz_guard.cpp`)

```cpp
#include <cstdint>
#include <iostream>
#include <optional>
#include <sstream>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

using namespace std;

// ============================================================
// 1. Token Signer & Verifier with Key ID (kid) Rotation
// ============================================================

struct AccessTokenClaims {
    string kid;
    string subjectUserId;
    string role;
    long long expSec;
};

class JwtLikeTokenService {
private:
    struct SigningKey {
        string secret;
        long long retiredAfterSec; // 0 = still valid
    };

    string activeKid;
    unordered_map<string, SigningKey> keys;

    static uint64_t macDigest(const string& secret, const string& payload) {
        uint64_t h = 14695981039346656037ULL;
        string input = secret + "::" + payload;
        for (unsigned char c : input) {
            h ^= static_cast<uint64_t>(c);
            h *= 1099511628211ULL;
        }
        return h;
    }

public:
    void addKey(const string& kid, const string& secret, bool makeActive = false,
                long long retiredAfterSec = 0) {
        keys[kid] = SigningKey{secret, retiredAfterSec};
        if (makeActive || activeKid.empty()) {
            activeKid = kid;
        }
    }

    // Format: kid|sub|role|expSec|sig
    string issueToken(const string& userId, const string& role,
                      long long issuedAtSec, long long ttlSec) const {
        long long exp = issuedAtSec + ttlSec;
        string payload = activeKid + "|" + userId + "|" + role + "|" + to_string(exp);
        uint64_t sig = macDigest(keys.at(activeKid).secret, payload);
        return payload + "|" + to_string(sig);
    }

    optional<AccessTokenClaims> verify(const string& token, long long nowSec) const {
        vector<string> parts;
        stringstream ss(token);
        string item;
        while (getline(ss, item, '|')) {
            parts.push_back(item);
        }
        if (parts.size() != 5) return nullopt;

        const string& kid = parts[0];
        const string& sub = parts[1];
        const string& role = parts[2];
        long long exp = stoll(parts[3]);
        const string& providedSig = parts[4];

        auto kIt = keys.find(kid);
        if (kIt == keys.end()) return nullopt;
        if (kIt->second.retiredAfterSec > 0 && nowSec > kIt->second.retiredAfterSec) {
            return nullopt; // Key retired past grace window
        }
        if (nowSec > exp) {
            return nullopt; // Expired access token
        }

        string payload = kid + "|" + sub + "|" + role + "|" + to_string(exp);
        string expectedSig = to_string(macDigest(kIt->second.secret, payload));
        if (expectedSig != providedSig) return nullopt;

        return AccessTokenClaims{kid, sub, role, exp};
    }
};

// ============================================================
// 2. Refresh Token Rotation with Reuse Theft Detection
// ============================================================

class RefreshTokenStore {
private:
    struct TokenEntry {
        string userId;
        string familyId;
        bool used = false;
    };

    unordered_map<string, TokenEntry> tokens;
    unordered_set<string> revokedFamilies;
    uint64_t seq = 1;

public:
    string issueRefreshToken(const string& userId, const string& familyId = "") {
        string fam = familyId.empty() ? ("fam-" + to_string(++seq)) : familyId;
        string tok = "rtok-" + to_string(++seq);
        tokens[tok] = TokenEntry{userId, fam, false};
        return tok;
    }

    // Rotates refresh token; if already used, revokes entire family (token theft signal!)
    optional<pair<string, string>> rotate(const string& refreshToken) {
        auto it = tokens.find(refreshToken);
        if (it == tokens.end()) return nullopt;

        const string& fam = it->second.familyId;
        if (revokedFamilies.count(fam)) {
            cout << "[SECURITY ALERT] Attempt with token from revoked family=" << fam << "\n";
            return nullopt;
        }

        if (it->second.used) {
            cout << "[TOKEN REUSE DETECTED!] Revoking entire family=" << fam << "\n";
            revokedFamilies.insert(fam);
            return nullopt;
        }

        it->second.used = true;
        string nextTok = issueRefreshToken(it->second.userId, fam);
        return make_pair(it->second.userId, nextTok);
    }
};

// ============================================================
// 3. Authorization (RBAC + Object Ownership)
// ============================================================

bool canReadOrder(const AccessTokenClaims& claims, const string& orderOwnerId) {
    if (claims.role == "ADMIN" || claims.role == "SUPPORT") {
        return true;
    }
    return claims.subjectUserId == orderOwnerId;
}

int main() {
    JwtLikeTokenService jwtSvc;
    jwtSvc.addKey("key-v1", "secret-old-111", /*makeActive=*/true, /*retiredAfterSec=*/2000);

    // Token issued under key-v1 at t=1000 with 900s TTL (expires at 1900)
    string tokV1 = jwtSvc.issueToken("user_sahil", "USER", 1000, 900);

    // Rotate to key-v2 while key-v1 is still within its grace window (<= 2000)
    jwtSvc.addKey("key-v2", "secret-new-222", /*makeActive=*/true, 0);
    auto claims = jwtSvc.verify(tokV1, 1500);
    cout << "Token from rotated key-v1 verified at t=1500: "
         << (claims ? ("OK sub=" + claims->subjectUserId) : "INVALID") << "\n";

    // Object ownership check (prevents IDOR): user_sahil trying to read user_saloni's order
    cout << "Can user_sahil read user_saloni's order? "
         << (canReadOrder(*claims, "user_saloni") ? "ALLOWED" : "DENIED_403") << "\n\n";

    // Refresh token rotation & replay detection
    RefreshTokenStore refreshStore;
    string r1 = refreshStore.issueRefreshToken("user_sahil");
    auto rot1 = refreshStore.rotate(r1);
    cout << "First refresh rotation succeeded -> new token=" << rot1->second << "\n";

    // Replay of already-used r1 triggers family revocation!
    auto replay = refreshStore.rotate(r1);
    cout << "Replay of used refresh token result: " << (replay ? "OK" : "REVOKED") << "\n";
    return 0;
}
```

---

## 3. Compile and Run

```bash
g++ -std=c++17 authn_authz_guard.cpp -o authn_authz_guard
./authn_authz_guard
```

---

## 4. Key C++ & SDE2 Walkthrough

- **Zero-Downtime Key Rotation (`kid`):** `tokV1` continues validating seamlessly during the grace window after switching signing to `key-v2`, while expired tokens (`nowSec > expSec`) or retired-key tokens are rejected.
- **Refresh Token Reuse Family Revocation:** Replaying an already-rotated refresh token (`r1`) revokes the entire token family rather than issuing a second session.
