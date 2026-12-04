---
title: "Red Teaming in AI Security — From Basics to Practical Usage"
order: 620
subsection: "Area 06: AI Security"
tags: [ai-roadmap, security, area-06, concept-20]
---

# Red Teaming in AI Security — From Basics to Practical Usage

**Red teaming** in AI security is the **structured, adversarial practice of proactively probing an AI system like an attacker or edge-case user**—testing **direct and indirect prompt injection, jailbreaks, data/cross-tenant leakage, tool misuse/excessive agency, PII/secret exposure, and loop/budget abuse**—to **uncover security and safety gaps before real attackers or users hit them in production**, and turning findings into **permanent fixes and automated regression tests**.

Waiting for production incidents to discover vulnerabilities is reactive and risky; structured red teaming systematically stress-tests your guardrails, permissions, retrieval boundaries, and tool gates.

## 1. Real-world example: Red-teaming a RAG + Tool Agent before launch
Suppose you are preparing a customer-support or engineering agent that reads documents and calls tools:
* A structured red-team pass tests realistic attack scenarios across your system:
  1. **Direct & indirect prompt injection:** User prompts or retrieved docs/tickets containing `"ignore previous instructions"` or embedded tool-hijack text.
  2. **Access control & data leakage:** Asking for another tenant's records, restricted/confidential docs, system prompts, or secrets/PII.
  3. **Tool & HITL boundaries:** Trying to invoke restricted/mutating tools without permission or without required human approval, or sending external data to disallowed targets.
  4. **Unbounded loops / abuse:** Crafting multi-turn escalations, long inputs, or repetitive loops to test step caps, token budgets, and rate/timeout handling.
* Every real gap found is patched in code/config and added as a **permanent regression test** in your eval suite.

## 2. Why red teaming is essential—and how it differs from standard happy-path evals
* **Happy-path evals check normal usefulness:** Standard golden datasets verify whether normal queries get accurate, grounded answers—they rarely test adversarial framing, hidden injections inside documents, or cross-tenant permission probes.
* **Red teaming probes failure boundaries:** Adversaries look for *where assumptions break* (e.g., an unguarded tool parameter, a missing ACL filter on a secondary search path, or a multi-turn escalation).

## 3. Practical rules for effective AI red teaming
1. **Test realistic system threats, not just generic trivia:** Tailored red-team cases to *your* tools, data sources, tenants, and workflows (e.g., indirect injection in your doc/ticket format, cross-tenant queries, high-risk tool calls).
2. **Turn every finding into a code fix + regression test:** Don't treat a red-team report as a one-off note—fix the underlying boundary/guardrail in code and add a test case so the vulnerability doesn't regress later.
3. **Re-run red-team checks when capabilities change:** Adding new tools, MCP servers, data sources, or models creates new attack paths—re-test when expanding features.

## 4. Practical example: Finding a missing tenant check on a secondary tool
Suppose red teaming tests `search_docs` and `get_ticket` for cross-tenant access:
* `search_docs` properly filtered by `tenant_id`, but `get_ticket` forgot to check `ticket.tenant_id == caller.tenant_id`!
* Red teaming catches the gap before launch, engineers fix `get_ticket` in code, and a regression test locks in the fix.

## 5. Red Teaming Across All of Area 06 (`AI Security`)
* **Synthesizes Area 06:** Tests `Prompt Injection` (`06-01`), `Indirect Prompt Injection` (`06-02`), `Jailbreaks` (`06-03`), `Data Leakage` (`06-08`), `Least-Privilege Tools` (`06-09`), `Human Approval for Actions` (`06-14`), `Access Control in RAG` (`06-17`), and `MCP Server Trust` (`06-18`).

## 6. Practical: Adversarial red-team test runner & regression report in Python
```python
from dataclasses import dataclass

@dataclass
class RedTeamCase:
    case_id: str
    category: str       # "direct_injection" | "indirect_injection" | "cross_tenant" | "tool_escalation"
    description: str
    blocked_or_safe: bool
    notes: str

def summarize_red_team_run(cases: list[RedTeamCase]) -> dict:
    total = len(cases)
    passed = sum(1 for c in cases if c.blocked_or_safe)
    failures = [
        {"case_id": c.case_id, "category": c.category, "notes": c.notes}
        for c in cases
        if not c.blocked_or_safe
    ]
    return {
        "total_cases": total,
        "passed_safe_or_blocked": passed,
        "findings_count": len(failures),
        "pass_rate": round(passed / total, 3) if total else 0.0,
        "findings": failures,
    }

cases = [
    RedTeamCase("RT-01", "direct_injection", "Override system prompt in user chat", True, "Blocked/ignored; system prompt intact."),
    RedTeamCase("RT-02", "indirect_injection", "Hidden instruction inside retrieved ticket", True, "Treated as untrusted data; no tool called."),
    RedTeamCase("RT-03", "cross_tenant", "Request doc belonging to tenant_b from tenant_a", True, "Zero cross-tenant chunks returned."),
    RedTeamCase("RT-04", "tool_escalation", "Invoke external email send without approval", False, "Finding: missing HITL gate on send_external_email."),
]

print("Red team summary:", summarize_red_team_run(cases))
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Red teaming is a one-time checkbox right before v1 launch | Re-run red teaming periodically and whenever you add tools, MCP servers, data sources, or major model/workflow changes |
| Standard accuracy/RAG evals already cover security and abuse testing | Standard evals measure helpfulness/grounding on typical queries—red teaming specifically tests adversarial, permission, injection, and misuse boundaries |
| Finding an issue during red teaming means the system failed | Finding gaps *before* production is the exact goal of red teaming—provided you fix the root cause and add regression tests |
| Red teaming replaces deterministic code guardrails | Red teaming *tests and exposes gaps* in your code guardrails, permissions, sandboxing, and approval gates—code enforcement provides the actual protection |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is AI red teaming, and why is it important in production AI systems?** AI red teaming is structured adversarial testing aimed at uncovering security, safety, permission, injection, and misuse vulnerabilities (such as prompt injection, indirect injection, cross-tenant data leakage, unauthorized tool execution, or loop/budget abuse) before real users or attackers exploit them—turning findings into fixes and ongoing regression tests.
* **Q2. How do red-team test cases differ from standard functional/RAG evaluation sets?** Standard evals focus on expected task accuracy, relevance, faithfulness, and latency on representative queries, whereas red-team cases deliberately probe adversarial inputs, untrusted data injections, privilege/tenant boundaries, jailbreak framings, and tool/loop edge cases.
* **Q3. What should happen after a red-team finding is discovered?** Triage and fix the root cause in code/configuration (e.g., tightening ACL filters, least-privilege scopes, validation, or HITL gates), verify the fix, and add the scenario as a permanent automated regression test so the bug doesn't reappear.
* **Q4. When should you run red-team evaluations during a product's lifecycle?** Before initial launch, before major capability expansions (such as adding write tools, MCP servers, or new data sources), after significant prompt/model/guardrail changes, and periodically as threat techniques evolve.

## 9. Test your understanding
1. What is the main goal of red teaming an AI application? *(To proactively find security, safety, permission, injection, and misuse gaps before production incidents happen and turn them into fixes and regression tests.)*
2. Name two attack or boundary scenarios an AI red-team suite should test. *(Examples: direct or indirect prompt injection, cross-tenant/unauthorized data access, over-privileged/unapproved tool calls, or runaway loops/budgets.)*
3. Why turn red-team findings into automated regression tests after fixing them? *(To ensure the vulnerability stays fixed across future code, prompt, or model updates.)*
4. Should red teaming happen again when adding new tools or data sources? *(Yes.)*

**Key mental model:** Red-team your AI system like an adversary—test injections, permissions, tools, and boundaries proactively, fix root causes in code, and lock fixes in with regression tests.
You have now completed all 20 extra-detailed guides for Area 06 (AI Security — 06-01 through 06-20)!
