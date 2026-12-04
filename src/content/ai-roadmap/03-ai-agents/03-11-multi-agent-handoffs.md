---
title: "Multi-Agent Handoffs in AI Agents — From Basics to Practical Usage"
order: 311
subsection: "Area 03: AI Agents"
tags: [ai-roadmap, agents, area-03, concept-11]
---

# Multi-Agent Handoffs in AI Agents — From Basics to Practical Usage

**Multi-agent handoffs** transfer control, task context, and responsibility from one specialized agent to another—such as an **orchestrator/triage agent** handing a task to a **retrieval/research agent**, **code/diagnostic agent**, or **reporting agent**—when a sub-task falls into another agent's clear domain, toolset, or instruction set.

Instead of forcing one giant prompt and every tool in the system into a single monolithic agent, handoffs let each agent stay focused on a narrow role with scoped tools and clear pass-off state.

## 1. Real-world example: Routing an incident from Triage to Log/Config Specialist
Suppose a user asks an engineering assistant:
`Investigate why checkout-service is returning HTTP 502s and draft a concise status update for the team.`

With **multi-agent handoffs**:
1. **Triage / Coordinator Agent** receives the request, identifies that live service/log inspection is needed first, and hands off to the **Diagnostics Agent** (equipped with metrics/log/config tools) along with a structured handoff payload (`service="checkout-service"`, `symptom="HTTP 502"`).
2. **Diagnostics Agent** runs targeted tool checks, finds `upstream pool exhausted after deploy v4.12`, and hands findings back (or passes to the **Summary Agent**).
3. **Summary / Coordinator Agent** formats the final grounded response with exact findings and caveats—without exposing internal diagnostic chatter unnecessarily.

## 2. Why multi-agent handoffs help—and when a single agent is better
* **When handoffs help:**
  * Distinct sub-roles benefit from **different instructions, tool sets, or models** (e.g., a fast/cheap classifier or router vs. a specialized diagnostic/research worker).
  * Keeping each agent's prompt and tool catalog focused avoids tool sprawl and prompt bloat.
* **When a single agent is better:**
  * Many tasks don't need multiple agents—every handoff adds coordination logic, state passing, latency, and potential failure points where context or intent gets lost in translation. Start simple and add handoffs only when clear specialization pays off on evals.

## 3. Designing clean, reliable handoffs
1. **Explicit handoff schema/state:** Pass a structured summary/state object (`goal`, `findings_so_far`, `constraints`, `open_questions`, `artifacts`) rather than relying on ambiguous free-form chatter alone.
2. **Scoped tools & permissions per agent:** Give each specialist agent only the tools it actually needs—enforcing least privilege and authorization in code.
3. **Shared loop guardrails:** Enforce a global `max_handoffs` / `max_steps` cap, token/cost budget, and timeout across the whole multi-agent run so agents cannot bounce a task back and forth in a ping-pong loop.

## 4. Practical example: Preventing ping-pong loops between two agents
Suppose `AgentA` hands off to `AgentB`, and `AgentB` immediately hands back to `AgentA` without making progress:
* Without a **max handoff count** and **progress/termination check**, two agents can ping-pong back and forth burning tokens and latency.
* Setting `max_handoffs = 4` (and requiring concrete progress or escalation to fallback/human) keeps multi-agent execution bounded and predictable.

## 5. Multi-Agent Handoffs in Orchestration, Evals & Security
* **Trajectory & end-to-end evals:** Track not just the final answer, but handoff count, whether handoffs routed to the right specialist, latency, and total token cost.
* **Trust & permission boundaries:** Never let a handoff payload escalate privileges—permissions belong to the verified user/session and code-enforced tool layer.

## 6. Practical: Bounded multi-agent handoff router in Python
```python
from dataclasses import dataclass, field

@dataclass
class HandoffContext:
    goal: str
    current_agent: str
    handoff_count: int = 0
    max_handoffs: int = 4
    notes: list[str] = field(default_factory=list)
    final_output: str | None = None

def triage_agent(ctx: HandoffContext) -> str:
    ctx.notes.append("Triage: routed '502 errors' investigation to diagnostics_agent.")
    return "diagnostics_agent"

def diagnostics_agent(ctx: HandoffContext) -> str:
    ctx.notes.append("Diagnostics: found connection pool saturation on checkout-service.")
    return "reporter_agent"

def reporter_agent(ctx: HandoffContext) -> str:
    ctx.final_output = (
        "Root cause hypothesis: checkout-service connection pool saturation. "
        "Next step: inspect pool max size and recent deploy diff."
    )
    return "DONE"

AGENTS = {
    "triage_agent": triage_agent,
    "diagnostics_agent": diagnostics_agent,
    "reporter_agent": reporter_agent,
}

def run_with_handoffs(goal: str, start_agent: str = "triage_agent", max_handoffs: int = 4) -> HandoffContext:
    ctx = HandoffContext(goal=goal, current_agent=start_agent, max_handoffs=max_handoffs)

    while ctx.final_output is None:
        handler = AGENTS.get(ctx.current_agent)
        if not handler:
            ctx.final_output = f"Stopped: unknown agent '{ctx.current_agent}'."
            break

        next_target = handler(ctx)
        if next_target == "DONE":
            break

        ctx.handoff_count += 1
        if ctx.handoff_count > ctx.max_handoffs:
            ctx.final_output = "Stopped: exceeded maximum handoff limit."
            break
        ctx.current_agent = next_target

    return ctx

result = run_with_handoffs("Investigate checkout-service 502 errors.")
print("Handoffs:", result.handoff_count)
print("Notes:", result.notes)
print("Final Output:", result.final_output)
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Multi-agent handoffs automatically make every AI app smarter | Handoffs add coordination overhead, latency, and token cost—use them when distinct roles/tools/models genuinely help |
| Passing raw unedited message history is always enough for a handoff | Structured handoff state (`goal`, `findings`, `constraints`, `open_questions`) prevents lost context or ambiguity |
| Multi-agent systems don't need loop/handoff limits | Agents can bounce tasks back and forth—always enforce max handoffs/steps, budgets, and timeouts |
| A specialist agent can bypass permission rules during a handoff | Always enforce user/tenant authorization and tool permissions in code, never via agent-to-agent prose |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is a multi-agent handoff and when is it useful?** A handoff transfers task execution and relevant state from one agent to another specialized agent (with tailored instructions, tools, or model), which helps when a workflow spans distinct domains or benefits from focused toolsets/models.
* **Q2. What are the main trade-offs and failure modes of multi-agent handoffs?** Extra latency and token cost across model calls, context loss or misinterpretation between handoffs, and potential ping-pong loops if handoff limits and stop rules aren't enforced.
* **Q3. How do you design reliable handoff state between agents?** Pass explicit, structured state (current objective, verified findings/tool outputs so far, constraints, and remaining sub-task) alongside relevant context rather than leaving intent implicit.
* **Q4. Why should you start with a single agent before adding multi-agent handoffs?** A single agent with clean tools and prompts is simpler to debug, faster, and cheaper to run—add handoffs when complexity or specialization demonstrably improves eval results.

## 9. Test your understanding
1. What happens during a multi-agent handoff? *(Control and relevant task state transfer from one agent to another specialized agent.)*
2. Why cap `max_handoffs` across a multi-agent run? *(To prevent back-and-forth loops and bound latency and token cost.)*
3. What should a good handoff payload include? *(Clear goal, findings/results gathered so far, constraints, and what the next agent needs to do.)*
4. Should you add multi-agent handoffs to every simple prompt? *(No—only when specialization genuinely helps and is validated on evals.)*

**Key mental model:** Multi-agent handoffs divide complex work across focused specialists with explicit state transfer—keep handoffs bounded, structured, and earned through real task complexity.
