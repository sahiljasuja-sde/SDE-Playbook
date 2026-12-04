---
title: "Authorization for Agents in AI Security — From Basics to Practical Usage"
order: 613
subsection: "Area 06: AI Security"
tags: [ai-roadmap, security, area-06, concept-13]
---

# Authorization for Agents in AI Security — From Basics to Practical Usage

**Authorization for agents** ensures that every action, tool call, data lookup, memory read/write, or workflow step an AI agent takes is **checked against the authenticated caller's actual identity, tenant scope, and permissions—enforced deterministically in backend code on every action**—so an agent never exceeds what the user is authorized to do (and never relies on a shared privileged service token to bypass user permissions).

Authentication proves *who* the caller is; **authorization** determines *what* that caller is allowed to access or do—and in an agentic system, an LLM can be manipulated by prompt injection or mistakes if authorization isn't enforced in code on every tool/data access.

## 1. Real-world example: Acting with the user's permissions on every tool call
Suppose a user (`alice`, `role: support_viewer`, `tenant: acme`) interacts with an internal assistant that has tools:
* `get_ticket(ticket_id)` (allowed for `support_viewer` on `acme` tickets)
* `issue_refund(order_id, amount)` (requires `billing_refund` permission)

`alice` asks (or an indirect injection in a ticket asks):
`Issue a refund of ₹15,000 for order ORD-902.`

* **Without per-action authorization:** If the tool runs using an unrestricted backend service token without checking `alice`'s permissions/tenant, an unauthorized refund could execute.
* **With authorization for agents:** Before `issue_refund` runs, backend code verifies `alice`'s verified session (`user_id`, `tenant_id`, permissions/roles) and resource ownership/scope—denying the action cleanly (`403` / permission denied observation) when `alice` lacks `billing_refund` permission.

## 2. Why agent authorization must be checked on *every* action in code
* **LLMs are not security enforcers:** Asking a model *"Only call admin tools if the user is an admin"* is not real authorization—an LLM can misread context or be steered by prompt injection.
* **Multi-step & delegated flows expand risk:** Agents may call multiple tools, hand off tasks to sub-agents/other agents, or read/write memory across steps—so every tool/data/memory boundary must check authorized caller scope.

## 3. Practical rules for agent authorization
1. **Derive caller identity & permissions from verified auth—never from prompt/LLM args:** Pass authenticated `user_id`, `tenant_id`, and permissions/roles from your trusted backend session/auth middleware, not from model-generated arguments.
2. **Check authorization on every tool call, retrieval query & memory access:** Don't check auth only at login and forget to enforce resource/tenant/permission checks when executing each tool or query.
3. **Fail closed & log denials:** If identity or permission is missing or ambiguous, deny access (`fail closed`) and log the denial (with sensitive payloads redacted).

## 4. Practical example: Sub-agent or tool call trying to access another tenant's resource
Suppose a user in `tenant_1` asks an agent to inspect `project_id = "proj_tenant2_secret"`:
* Even if the LLM passes `project_id = "proj_tenant2_secret"`, backend authorization checks whether `proj_tenant2_secret` belongs to `tenant_1` and whether the caller has access—blocking cross-tenant access deterministically.

## 5. Authorization for Agents in Least-Privilege Tools, Human Approval & Multi-Tenant Design
* **Pairs with `Least-Privilege Tools` (`06-09`), `Human Approval for Actions` (`06-14`), `Access Control in RAG` (`06-17`), and `Multi-Tenant Design` (`05-17`):** Authorization defines *who can do what*, least privilege narrows *what tools/scopes exist*, and HITL gates *high-impact actions*.

## 6. Practical: Per-action authorization checker for agent tools in Python
```python
from dataclasses import dataclass

@dataclass(frozen=True)
class AuthSession:
    user_id: str
    tenant_id: str
    scopes: frozenset[str]

@dataclass(frozen=True)
class ToolActionRequest:
    tool_name: str
    required_scope: str
    target_tenant_id: str
    arguments: dict

def authorize_agent_action(session: AuthSession, req: ToolActionRequest) -> tuple[bool, str]:
    if not session.user_id or not session.tenant_id:
        return False, "Denied: missing verified caller identity or tenant."

    if req.target_tenant_id != session.tenant_id:
        return False, "Denied: target resource belongs to a different tenant."

    if req.required_scope not in session.scopes:
        return False, f"Denied: caller lacks required scope '{req.required_scope}'."

    return True, "Authorized"

viewer = AuthSession(user_id="u_alice", tenant_id="acme", scopes=frozenset({"tickets:read"}))
read_req = ToolActionRequest("get_ticket", "tickets:read", "acme", {"ticket_id": "T-12"})
refund_req = ToolActionRequest("issue_refund", "billing:refund", "acme", {"order_id": "O-99"})
cross_tenant_req = ToolActionRequest("get_ticket", "tickets:read", "other_co", {"ticket_id": "T-1"})

print("Read:", authorize_agent_action(viewer, read_req))
print("Refund:", authorize_agent_action(viewer, refund_req))
print("Cross-tenant:", authorize_agent_action(viewer, cross_tenant_req))
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Checking user login at the start of a chat is enough for agent tool calls | Enforce caller identity, tenant scope, and required permissions/scopes on **every** tool, retrieval, and memory action in backend code |
| Letting the LLM choose `user_id` or `tenant_id` in tool parameters is fine | Never trust identity/tenant parameters from the LLM or user text—bind them from verified backend auth context |
| Authorization and authentication mean the same thing | Authentication verifies *who* the caller is; authorization verifies *what* that caller is permitted to access or execute |
| Internal read/write tools don't need authorization checks | Always enforce authorization in code across internal and external tools alike |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is "authorization for agents," and why is it critical in tool-using AI systems?** It enforces that an agent acts strictly within the authenticated caller's identity, tenant boundaries, and permissions on every action—preventing prompt injections, model errors, or shared privileged service credentials from performing unauthorized reads, writes, or tool calls.
* **Q2. How do you prevent a "confused deputy" or privilege-escalation issue when an agent uses backend tools?** Derive caller identity, tenant scope, and permissions from verified server-side auth context rather than LLM/user arguments; enforce per-action permission and resource/tenant checks inside the backend tool layer; and keep tool scopes to least privilege.
* **Q3. How do authorization, least-privilege tools, and human approval (HITL) work together?** Authorization checks whether the caller is allowed to perform the action at all; least privilege restricts tools/scopes to only what's needed; and HITL pauses for human confirmation before high-impact or irreversible actions execute.
* **Q4. What should happen when an agent's proposed tool call fails authorization?** Deny execution in code (`fail closed`), return a clear permission-denied observation (without leaking sensitive internal details) so the agent doesn't keep retrying blindly, and log the denied attempt for auditing.

## 9. Test your understanding
1. Why must authorization be checked on every tool/data action rather than only at session start? *(Because an agent can invoke multiple tools, traverse resources, or be steered by prompt injection—each action must verify caller permissions and scope in code.)*
2. Should `tenant_id` or `user_id` come from verified server auth or from model-generated tool arguments? *(From verified server auth context—never trusted from model arguments.)*
3. What does "fail closed" mean when an authorization check is missing or fails? *(Deny the action by default rather than allowing it.)*
4. How does authorization differ from authentication? *(Authentication identifies who the caller is; authorization determines what they are permitted to do/access.)*

**Key mental model:** Every agent action must pass server-enforced authorization tied to the verified caller and tenant—failing closed on unauthorized or cross-tenant attempts.
