---
title: "ReAct Pattern in AI Agents — From Basics to Practical Usage"
order: 303
subsection: "Area 03: AI Agents"
tags: [ai-roadmap, agents, area-03, concept-03]
---

# ReAct Pattern in AI Agents — From Basics to Practical Usage

The **ReAct (Reason + Act)** pattern is a classic agent prompting/execution structure where the model alternates between **reasoning** (analyzing what is known, what is missing, and what to do next) and **acting** (calling a tool with arguments and observing the returned result) in interleaved steps until it has enough information to answer.

Instead of acting blindly without stating why or guessing an answer without checking evidence, ReAct pairs explicit step-by-step reasoning with concrete tool actions and observations.

## 1. Real-world example: Checking customer plan & feature flag eligibility
Suppose a user asks:
`Why isn't the "Scheduled Reports" button visible for workspace ws_771?`

A **ReAct** trace across iterations looks like:
* **Thought 1:** I need to see workspace `ws_771`'s current subscription plan and active feature flags.
* **Action 1:** `get_workspace_config(workspace_id="ws_771")`
* **Observation 1:** `plan="starter"`, `flags={"scheduled_reports": false}`
* **Thought 2:** Starter plan doesn't include `scheduled_reports` by default; let me check plan entitlement rules for `scheduled_reports`.
* **Action 2:** `lookup_plan_feature(feature="scheduled_reports")`
* **Observation 2:** `available_on=["growth", "enterprise"]`
* **Thought 3:** I now have both the workspace's current plan/flag state and the feature's plan requirement. I can give a clear, accurate explanation.
* **Final Answer:** Workspace `ws_771` is currently on the `starter` plan with `scheduled_reports` disabled; `scheduled_reports` requires the `growth` or `enterprise` plan.

## 2. Why ReAct became a foundational agent pattern
* **Connects reasoning with grounded observations:** Reasoning helps choose the next tool/query, while real tool observations ground decisions in actual data rather than pure speculation.
* **Readable debugging & error analysis:** Structured `Thought` / `Action` / `Observation` steps make it straightforward for engineers to trace where a trajectory went off track.

## 3. Practical nuances when using ReAct in modern systems
* **Native tool calling vs. raw text tags:** Many modern models/SDKs use structured native tool-call blocks rather than fragile regex parsing of `"Action: ..."` strings—use structured schemas/SDKs where supported for cleaner parsing.
* **Internal vs. user-visible output:** Keep intermediate reasoning/tool steps internal or well-scoped rather than exposing raw internal thoughts or sensitive tool payloads unintentionally to end users.
* **Reasoning can still be wrong:** A plausible `Thought` can still pick a flawed tool or misread an observation—always validate actions in code and test with evals.

## 4. Practical example: Catching a bad assumption via Observation
Suppose a model's `Thought` assumes a user's token expired (`"401 usually means expired token"`), calls `inspect_auth_token(...)`, and the `Observation` shows the token is valid for 12 more hours while `scope` is missing `reports:read`:
* ReAct lets the model adjust its next step based on the **Observation** (`check_role_scopes(...)`) instead of doubling down on a wrong initial guess.

## 5. ReAct in Agents, Memory & Evals
* **Trajectory Evals:** Evaluate not just the final answer, but whether intermediate tool choices and arguments made sense given observations.
* **Context & loop bounds:** Keep observations concise and enforce `max_steps` so ReAct loops stay fast and within budget.

## 6. Practical: Trace a structured ReAct-style step controller in Python
```python
from dataclasses import dataclass

@dataclass
class ReactStep:
    step_num: int
    thought: str
    action: str | None
    observation: str | None

def run_demo_react(workspace_id: str) -> list[ReactStep]:
    trace: list[ReactStep] = []

    # Step 1: Reason -> Act -> Observe
    t1 = f"Check current plan and feature flags for {workspace_id}."
    a1 = f"get_workspace(workspace_id='{workspace_id}')"
    o1 = "plan='starter', enabled_features=['basic_exports']"
    trace.append(ReactStep(1, t1, a1, o1))

    # Step 2: Reason -> Act -> Observe
    t2 = "Workspace is on 'starter'; verify which plan enables 'scheduled_reports'."
    a2 = "get_feature_eligibility(feature='scheduled_reports')"
    o2 = "eligible_plans=['growth', 'enterprise']"
    trace.append(ReactStep(2, t2, a2, o2))

    # Step 3: Final synthesis (no further tool needed)
    t3 = "Both workspace plan and feature eligibility are confirmed; synthesize answer."
    trace.append(ReactStep(3, t3, None, None))
    return trace

steps = run_demo_react("ws_771")
for s in steps:
    print(f"Step {s.step_num}: Thought={s.thought} | Action={s.action} | Obs={s.observation}")
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| ReAct is a separate model architecture | ReAct is a reasoning-and-acting loop/prompting pattern built on top of LLMs and tools |
| A `Thought` step is automatically factually true | Reasoning can still make false assumptions; observations and code validation ground execution |
| You must parse raw `"Action:"` text with brittle regex | Modern tool-calling schemas/SDKs provide structured tool calls that are much easier and safer to parse |
| ReAct loops don't need step limits | Always enforce `max_steps`, timeouts, and budgets so loops cannot run indefinitely |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is the ReAct pattern in AI agents?** ReAct stands for Reason + Act: an iterative pattern where the model reasons about what step/information is needed next, performs a tool action, observes the result, and repeats until reaching a final answer.
* **Q2. How does combining reasoning with tool observations help compared to reasoning alone?** Pure reasoning can extrapolate from stale or incomplete knowledge, whereas acting via tools brings in fresh external data/state and lets observations correct earlier hypotheses.
* **Q3. What are practical pitfalls when implementing ReAct in production?** Unbounded loops, verbose tool observations bloating context, brittle text parsing if not using structured tool calls, and trusting unvalidated model decisions for side effects.
* **Q4. How do ReAct traces help during debugging and evaluation?** They expose the sequence of thoughts, tool calls, and observations so engineers can pinpoint whether failures came from bad tool selection, bad arguments, missing data, or faulty synthesis.

## 9. Test your understanding
1. What do "Re" and "Act" stand for in the ReAct pattern? *(Reason and Act—interleaved with observing tool results.)*
2. Why is observing a tool result helpful after forming a `Thought`? *(It grounds the next step in actual external data/state and can correct wrong assumptions.)*
3. Should you rely on raw text regex parsing over structured tool calling when structured tool calls are supported? *(Prefer structured tool calling/validation for reliability.)*
4. Do ReAct traces still need step limits and budgets? *(Yes.)*

**Key mental model:** ReAct alternates reasoning and tool actions with real observations—pair it with structured tool schemas, step limits, and code-level guardrails.
