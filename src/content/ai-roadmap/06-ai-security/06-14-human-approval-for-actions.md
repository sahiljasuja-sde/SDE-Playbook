---
title: "Human Approval for Actions in AI Security — From Basics to Practical Usage"
order: 614
subsection: "Area 06: AI Security"
tags: [ai-roadmap, security, area-06, concept-14]
---

# Human Approval for Actions in AI Security — From Basics to Practical Usage

**Human approval for actions** (a core **Human-in-the-Loop** security control) requires an **explicit human confirmation** before an AI agent executes a **high-impact, irreversible, external-facing, financial, or security-sensitive action**—such as sending emails/messages to real recipients, issuing refunds or payments, deleting or overwriting data, modifying production configs/permissions, or deploying changes—enforced **deterministically in application code** rather than left to model promises.

Even when a model is authorized to use a tool in general, high-stakes actions with real-world consequences outside the chat window benefit from a human-in-the-loop approval checkpoint before execution.

## 1. Real-world example: Confirming an external email or destructive action
Suppose a user or workflow asks an assistant:
`Draft an incident postmortem summary and email it to all external customers on the status list.`

* **Without human approval:** If the agent has a `send_email` tool and fires immediately, an unreviewed draft, wrong recipient list, or prompt-injected/misunderstood instruction could send an external communication that cannot be unsent.
* **With human approval for actions:**
  1. The agent prepares the exact action details (`tool: send_email`, `recipients`, `subject`, `body_preview`, `reason`).
  2. Execution **pauses** in code and presents a clear approval request to the human reviewer.
  3. Only if the human **explicitly approves** (and validates/confirms) does the backend execute `send_email`; if **rejected**, the email is never sent and the rejection feedback returns to the agent.

## 2. Which actions should typically require human approval?
* **Irreversible or destructive actions:** Deleting records/files/resources, dropping/overwriting data, or revoking/altering critical access.
* **External communications & real-world side effects:** Sending external emails/slack messages/tickets, posting publicly, or triggering external webhooks/APIs.
* **Financial, billing & production state mutations:** Refunds, payments, quota/billing changes, or production config/deployment mutations.

## 3. Practical rules for human approval gates
1. **Enforce the pause & gate in code before tool execution:** Intercept sensitive tools/thresholds in your tool runner/orchestrator so the underlying side effect cannot run until approval is recorded.
2. **Show concrete, accurate action details:** Present the exact tool name, key parameters, target resource/recipient, and rationale—never hide risky actions behind vague phrasing.
3. **Handle rejection, edits & expiration cleanly:** If rejected, do not run the action and pass the reason back cleanly; if approvals time out/expire, require fresh confirmation rather than executing stale approvals.

## 4. Practical example: Amount threshold triggering approval
Suppose small read-only lookups run automatically, while refunds `> ₹1,000` (or any refund/deletion) require human approval:
* Defining explicit risk rules/thresholds in code makes approval behavior predictable, auditable, and consistent.

## 5. Human Approval for Actions in HITL, Least-Privilege Tools & Checkpoints
* **Pairs with `Human-in-the-Loop` (`03-12`), `Least-Privilege Tools` (`06-09`), `Authorization for Agents` (`06-13`), and `State and Checkpoints` (`03-15`):** Persisting run state while waiting for approval lets workflows pause and resume cleanly.

## 6. Practical: Action approval gate with audit trail in Python
```python
from dataclasses import dataclass, field
from typing import Callable

ACTIONS_REQUIRING_APPROVAL = {"send_external_email", "delete_resource", "issue_refund"}

@dataclass
class ApprovalRequest:
    action_id: str
    tool_name: str
    params: dict
    summary: str

@dataclass
class AuditEntry:
    action_id: str
    tool_name: str
    decision: str  # "approved" | "rejected" | "auto_allowed"
    note: str

class ActionApprovalGate:
    def __init__(self, reviewer_fn: Callable[[ApprovalRequest], tuple[bool, str]]):
        self.reviewer_fn = reviewer_fn
        self.audit_log: list[AuditEntry] = []

    def run_or_gate(self, action_id: str, tool_name: str, params: dict, summary: str, executor_fn: Callable[[dict], dict]) -> dict:
        if tool_name not in ACTIONS_REQUIRING_APPROVAL:
            res = executor_fn(params)
            self.audit_log.append(AuditEntry(action_id, tool_name, "auto_allowed", "Low-risk/non-gated tool"))
            return {"status": "executed", "result": res}

        req = ApprovalRequest(action_id=action_id, tool_name=tool_name, params=params, summary=summary)
        approved, note = self.reviewer_fn(req)
        if not approved:
            self.audit_log.append(AuditEntry(action_id, tool_name, "rejected", note))
            return {"status": "blocked_pending_or_rejected", "tool": tool_name, "note": note}

        res = executor_fn(params)
        self.audit_log.append(AuditEntry(action_id, tool_name, "approved", note))
        return {"status": "executed_after_approval", "result": res}

def mock_send_email(params: dict) -> dict:
    return {"sent_to": params["to"], "delivered": True}

def reject_external_send(req: ApprovalRequest) -> tuple[bool, str]:
    return (False, "External recipient list needs legal/comms review first.")

gate = ActionApprovalGate(reject_external_send)
out = gate.run_or_gate(
    action_id="act_01",
    tool_name="send_external_email",
    params={"to": "customers@example.com", "subject": "Update"},
    summary="Send update email to external customers.",
    executor_fn=mock_send_email,
)
print("Result:", out)
print("Audit log:", gate.audit_log)
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Putting "Please ask the user before deleting or sending anything" in the system prompt enforces approval | Enforce approval gates in code before the tool executes—never rely solely on prompt instructions |
| Every single read-only query needs a human approval prompt | Gating trivial read-only checks causes approval fatigue—focus human approval on high-impact, irreversible, external, financial, or sensitive actions |
| If a human rejects an action, the tool still executes with a warning | When rejected in code, the side-effecting tool must **not** execute |
| Approval decisions don't need logging | Log approval/rejection decisions, action details, and reviewer notes for auditability and debugging |

## 8. SDE2 / AI engineering interview questions
* **Q1. Why is human approval for actions essential for agent safety?** Because agents can take real-world, external, financial, or irreversible actions (sending messages, deleting data, issuing refunds, changing configs/permissions)—and a human approval gate before execution prevents costly or irreversible mistakes caused by model errors, ambiguity, or prompt injection.
* **Q2. How do you enforce human approval reliably in an agent architecture?** Intercept sensitive tool calls/risky actions in code before execution, persist checkpoint state while awaiting review, present clear action details/parameters to the human, execute only upon explicit approval, and return rejection notes cleanly when declined.
* **Q3. How do you choose which actions require human approval vs. run autonomously?** Gate high-impact, irreversible, external-facing, financial, or privilege/production-mutating actions (or actions exceeding safe thresholds), while allowing low-risk read-only actions to run autonomously so users aren't slowed down by constant prompts.
* **Q4. What happens if an approval request times out or is rejected?** If rejected, do not run the action and pass the rejection feedback to the agent; if timed out/expired, keep the action blocked and require a fresh review rather than executing silently later.

## 9. Test your understanding
1. Which types of actions are prime candidates for human approval before execution? *(Irreversible/destructive actions, external communications, financial/refund actions, or production config/permission changes.)*
2. Why enforce human approval in code rather than only asking in the prompt? *(Code blocks execution deterministically until approved, whereas prompt instructions can be ignored or overridden.)*
3. What should happen to the sensitive tool if the human reviewer rejects the request? *(The tool must not execute.)*
4. Why avoid requiring human approval on every minor read-only step? *(It hurts usability and causes approval fatigue.)*

**Key mental model:** Put deterministic human approval gates in code ahead of high-impact or irreversible agent actions—showing clear details, halting on rejection, and logging decisions.
