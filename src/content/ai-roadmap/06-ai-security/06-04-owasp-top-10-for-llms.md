---
title: "OWASP Top 10 for LLMs in AI Security — From Basics to Practical Usage"
order: 604
subsection: "Area 06: AI Security"
tags: [ai-roadmap, security, area-06, concept-04]
---

# OWASP Top 10 for LLMs in AI Security — From Basics to Practical Usage

The **OWASP Top 10 for LLM Applications** is a widely used **security risk checklist and reference taxonomy** highlighting the most critical vulnerabilities and failure modes in LLM and generative AI systems—such as **prompt injection**, **sensitive information / data leakage**, **supply-chain & untrusted model/plugin/data risks**, **data/model poisoning**, **improper output handling**, **excessive agency**, **system prompt leakage**, **vector/embedding weaknesses**, **misinformation**, and **unbounded consumption** (excessive tokens/loops/compute/cost).

Instead of guessing security risks ad hoc, engineers use the OWASP LLM risk list as a **structured threat-modeling and security review checklist** when designing, auditing, and testing AI features.

## 1. Real-world example: Threat-modeling a RAG + Tool Agent before launch
Suppose you are reviewing a new internal RAG + Agent feature that searches company docs, queries a ticket tool, and posts summaries:
* Using the OWASP LLM risk checklist prompts concrete security questions across the architecture:
  * *Injection:* Can untrusted text in user prompts, docs, or tool outputs hijack instructions?
  * *Sensitive Info / Data Leakage:* Could unauthorized users retrieve restricted docs or leak PII/secrets/system details?
  * *Excessive Agency:* Does the agent have overly broad write/delete/external tools or unapproved high-impact actions?
  * *Unbounded Consumption:* Can huge prompts, multi-step loops, or bursty traffic exhaust token budgets, latency, or rate limits?

## 2. How to use the OWASP LLM Top 10 practically as an engineer
* **Threat modeling & design reviews:** Walk through relevant risk categories during architecture design so mitigations (auth/ACLs, least-privilege tools, HITL gates, input/output validation, token/step budgets, secret management) are built in early—not bolted on after an incident.
* **Security test & red-team coverage:** Turn top risks into concrete test cases in your evaluation/red-team suite (injection payloads, cross-tenant access checks, PII/secret leak checks, tool-permission tests, and loop/budget stress tests).

## 3. Practical rules when applying OWASP LLM risks
1. **Map risks to concrete code controls:** Every risk on a checklist only helps if tied to specific engineering controls (server-side auth/filters, schema/path/domain validation, HITL approval, secret redaction, step/token caps).
2. **Prioritize by your actual attack surface:** A read-only FAQ bot has a different risk profile than a multi-tenant agent with write tools, external APIs, or uploaded documents—focus deepest effort on your highest-impact surfaces.
3. **Re-check when capabilities or data change:** Adding a new tool, MCP server, data source, or model changes your risk surface—review again when expanding capabilities.

## 4. Practical example: Adding a new write/external tool changes risk
Suppose v1 of your assistant only reads internal docs (`read_only`), and v2 adds `send_email` or `update_config`:
* Adding side-effecting capabilities increases **excessive agency** and **injection impact**—requiring stricter authorization, argument validation, and human approval gates.

## 5. OWASP Top 10 for LLMs Across Area 06 (`AI Security`)
* **Connects all of Area 06:** Maps directly to `Prompt Injection` (`06-01`), `Indirect Prompt Injection` (`06-02`), `Output Validation` (`06-06`), `PII Redaction` (`06-07`), `Data Leakage` (`06-08`), `Least-Privilege Tools` (`06-09`), `Access Control in RAG` (`06-17`), and `Red Teaming` (`06-20`).

## 6. Practical: Security threat-checklist evaluator for an AI feature spec in Python
```python
from dataclasses import dataclass

@dataclass
class AiFeatureSecuritySpec:
    has_server_auth_and_acl_filters: bool
    treats_retrieved_data_as_untrusted: bool
    enforces_least_privilege_tools_and_hitl: bool
    validates_outputs_and_redacts_pii: bool
    enforces_step_and_token_budgets: bool
    stores_secrets_outside_prompts_and_code: bool

def audit_feature_checklist(spec: AiFeatureSecuritySpec) -> dict:
    checks = {
        "injection_and_data_boundary": spec.treats_retrieved_data_as_untrusted,
        "access_control_and_data_leakage": spec.has_server_auth_and_acl_filters,
        "excessive_agency_and_hitl": spec.enforces_least_privilege_tools_and_hitl,
        "output_handling_and_pii": spec.validates_outputs_and_redacts_pii,
        "unbounded_consumption_loops_cost": spec.enforces_step_and_token_budgets,
        "secrets_management": spec.stores_secrets_outside_prompts_and_code,
    }
    gaps = [name for name, ok in checks.items() if not ok]
    return {
        "passed_checks": sum(1 for v in checks.values() if v),
        "total_checks": len(checks),
        "gaps": gaps,
        "ready_for_review": len(gaps) == 0,
    }

spec = AiFeatureSecuritySpec(
    has_server_auth_and_acl_filters=True,
    treats_retrieved_data_as_untrusted=True,
    enforces_least_privilege_tools_and_hitl=True,
    validates_outputs_and_redacts_pii=True,
    enforces_step_and_token_budgets=True,
    stores_secrets_outside_prompts_and_code=True,
)
print("Security checklist audit:", audit_feature_checklist(spec))
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| The OWASP Top 10 for LLMs is a software library or automatic firewall | It is a security risk reference/checklist used to guide threat modeling, architecture controls, and testing |
| Checking off items on a list once means your app can never be attacked | Security is ongoing—attackers adapt, and new tools, data sources, or features introduce new risks |
| "Unbounded consumption" only matters for billing | Runaway loops, huge contexts, or unthrottled bursts can also degrade latency, exhaust capacity, and cause outages |
| Every AI app has identical security priorities | Tailor controls to your actual data sensitivity, multi-tenancy, tool capabilities, and deployment model |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is the OWASP Top 10 for LLM Applications, and how do you use it in practice?** It is a curated checklist of major LLM security risks (such as prompt injection, sensitive data/system leakage, supply-chain/data issues, improper output handling, excessive agency, and unbounded consumption). In practice, engineers use it during design reviews and threat modeling to map each relevant risk to concrete code controls and adversarial test cases.
* **Q2. How does "excessive agency" show up in AI agents, and how do you mitigate it?** Excessive agency happens when an agent has overly broad tool access, unnecessary permissions, or can perform high-impact/irreversible actions without proper authorization, validation, or human approval. Mitigations include least-privilege tool scoping, server-side permission checks, strict argument/schema validation, sandboxing, step budgets, and HITL approval gates.
* **Q3. What does "unbounded consumption" mean in an LLM/agent system?** Uncontrolled resource usage—such as infinite or long agent loops, huge context windows, unthrottled bursts, or missing token/rate/timeout limits—that drives up cost, increases latency/timeouts, or strains infrastructure.
* **Q4. How do you turn security checklist items into verification rather than just documentation?** Convert each relevant risk into concrete automated unit/integration tests, adversarial injection/red-team prompts, permission/tenant boundary checks, and CI/eval gates.

## 9. Test your understanding
1. What is the OWASP Top 10 for LLMs primarily used for? *(As a structured security risk checklist for threat modeling, design reviews, and security testing of LLM/AI systems.)*
2. Name two risk areas commonly highlighted in LLM security reviews. *(Examples: prompt injection, sensitive data/system leakage, excessive agency, improper output handling, or unbounded consumption.)*
3. Why should checklist items be tied to code controls and tests? *(So protections are enforced deterministically and verified rather than existing only on paper.)*
4. Should you re-review security risks when adding new tools or data sources? *(Yes—new capabilities and data expand the attack surface.)*

**Key mental model:** Use the OWASP LLM risk list as a practical threat-modeling and testing checklist—turning key risks into concrete code boundaries, budgets, approvals, and adversarial evals.
