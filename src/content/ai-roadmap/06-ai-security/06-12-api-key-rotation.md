---
title: "API Key Rotation in AI Security — From Basics to Practical Usage"
order: 612
subsection: "Area 06: AI Security"
tags: [ai-roadmap, security, area-06, concept-12]
---

# API Key Rotation in AI Security — From Basics to Practical Usage

**API key rotation** is the practice of **periodically replacing active API keys and credentials** (on a regular schedule, before expiration, and **immediately** whenever a key is suspected leaked, exposed, or no longer needed)—ideally using **overlapping / dual-key cutover** so services update cleanly with **zero downtime**, while revoking old compromised or retired keys promptly.

Static long-lived API keys increase blast radius if leaked; regular rotation and rapid revocation limit how long any exposed credential remains usable.

## 1. Real-world example: Rotating an LLM/provider key with zero downtime
Suppose your production service uses `PRIMARY_LLM_API_KEY` (`key_v1`):
* **Scheduled rotation:**
  1. Generate a new key (`key_v2`) in your provider/secret store and add it to your secret manager.
  2. Roll out configuration/workers so new calls use `key_v2` while `key_v1` remains valid briefly during cutover (`overlapping transition`).
  3. Confirm traffic/health on `key_v2` with zero errors, then **revoke/delete `key_v1`**.
* **Incident / suspected leak rotation:** Immediately create a replacement key, switch active traffic to it, and **revoke the potentially exposed key right away**—don't wait for the next scheduled rotation window!

## 2. Why API key rotation matters in AI engineering
* **Limits exposure window if a key leaks:** If a key ever ends up in a log, laptop, or leaked config, timely rotation and revocation shrink the window of unauthorized usage or bill spikes.
* **Supports clean credential hygiene & least privilege:** Rotating keys and removing unused keys keeps access controlled and auditable across environments and services.

## 3. Practical rules for smooth key rotation
1. **Support overlapping keys / hot reload without restarts or dropped requests:** Allow switching active credentials cleanly (via secret reload or dual-key acceptance during cutover) so rotation doesn't cause outages.
2. **Revoke old keys after cutover (and immediately on suspected leaks):** Leaving old keys active indefinitely defeats the purpose of rotation; revoke retired keys once cutover finishes, and revoke immediately on any leak suspicion.
3. **Separate keys by environment & service:** Use distinct keys for dev, staging, and production—and separate keys where blast radius differs—so rotating or revoking one key doesn't disrupt unrelated environments.

## 4. Practical example: Key leaked in a public/shared snippet or log
Suppose an engineer spots an API key prefix in a debug log or accidental commit:
* Even if the exposure looks minor or accidental, treat it as compromised: generate a fresh key, deploy it, revoke the exposed key immediately, and audit/scrub where it appeared.

## 5. API Key Rotation in Secrets Management, Rate Limits & Deployment
* **Pairs with `Secrets Management` (`06-11`), `Provider Rate Limits` (`05-16`), and Deployment `Environment Configs` (`07-07`):** Smooth rotation depends on centralized secret storage, clean config reloads, and health/error monitoring.

## 6. Practical: Zero-downtime active/previous key holder & rotation helper in Python
```python
from dataclasses import dataclass

@dataclass
class KeyRing:
    active_key: str
    previous_key: str | None = None

    def rotate_to(self, new_key: str) -> None:
        clean = new_key.strip()
        if not clean or clean == self.active_key:
            raise ValueError("New key must be non-empty and distinct from active_key.")
        self.previous_key = self.active_key
        self.active_key = clean

    def finalize_revocation(self) -> str | None:
        retired = self.previous_key
        self.previous_key = None
        return retired

    def candidate_keys_for_auth(self) -> list[str]:
        # Active key first; previous key temporarily accepted during transition before revocation
        keys = [self.active_key]
        if self.previous_key:
            keys.append(self.previous_key)
        return keys

ring = KeyRing(active_key="key_v1_old")
ring.rotate_to("key_v2_new")
print("During cutover:", ring.candidate_keys_for_auth())
retired_key = ring.finalize_revocation()
print("After revoking old key:", ring.candidate_keys_for_auth(), "| Retired:", retired_key)
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| API key rotation only happens when a key is visibly stolen | Rotate keys periodically on a schedule as well as **immediately** upon any suspected leak or exposure |
| Rotating a key requires taking the app offline for hours | Overlapping/dual-key cutover and hot-reloaded secret config allow rotation with minimal or zero disruption |
| Leaving old keys active forever after rotation is harmless | Old keys remain usable if leaked—revoke retired keys once transition completes |
| Sharing one API key across local dev, CI, staging, and production is fine | Isolate credentials per environment so rotation, scoping, and revocation stay clean and contained |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is API key rotation, and when should you rotate keys?** API key rotation replaces active credentials with new ones and retires/revokes old ones; you should rotate both **on a regular schedule** (for credential hygiene) and **immediately** whenever a leak, exposure, or compromise is suspected or access is no longer needed.
* **Q2. How do you rotate an API key or credential without causing service downtime?** Stage the new key in your secret store, roll it out to active clients/workers (using overlap/dual-key support during transition if applicable), verify health and error rates, and then revoke/remove the old key.
* **Q3. Why is separating credentials across environments (dev, staging, prod) important during rotation?** It prevents local/staging/CI credentials from carrying production privileges and lets you rotate or revoke environment-specific keys independently without impacting production traffic.
* **Q4. What should you do right after discovering an accidental secret exposure?** Immediately generate and deploy a replacement key, revoke the exposed key, scrub/redact the exposed location (e.g., logs/repo/artifacts) where possible, and check usage/logs for anomalous activity.

## 9. Test your understanding
1. Name the two situations when API keys should be rotated. *(On a regular schedule, and immediately whenever a leak or exposure is suspected.)*
2. Why revoke old keys after transitioning to a new key? *(So retired/potentially exposed keys cannot continue to be used.)*
3. How can overlapping keys help during rotation? *(They allow traffic to transition cleanly to the new key before revoking the old one, minimizing downtime.)*
4. Should production and development share the exact same API key? *(No—keep environment credentials separated.)*

**Key mental model:** Rotate API keys routinely and revoke exposed/retired keys immediately—using clean cutover and isolated environment credentials so rotation is routine and safe.
