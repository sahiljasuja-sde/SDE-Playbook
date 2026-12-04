---
title: "Planning in AI Agents — From Basics to Practical Usage"
order: 304
subsection: "Area 03: AI Agents"
tags: [ai-roadmap, agents, area-03, concept-04]
---

# Planning in AI Agents — From Basics to Practical Usage

**Planning** in an AI agent is breaking a complex or multi-part goal into **smaller, ordered (or dependent) steps** before or while acting—and **updating the plan** dynamically as intermediate tool results, new findings, or errors come in.

Instead of improvising one ad-hoc step at a time with no big-picture structure, planning helps an agent stay organized across multi-step workflows while adapting when reality surprises it.

## 1. Real-world example: Migrating an API client & verifying tests
Suppose a developer asks a coding/engineering agent:
`Find all callers of legacy_fetch_user() in the repo, update them to fetch_user_v2(), and summarize any breaking signature differences.`

A structured plan might start as:
1. Search codebase for `legacy_fetch_user` references and inspect its signature vs. `fetch_user_v2`.
2. Group callers by file/module and check required argument/return changes.
3. Apply updates carefully and run unit tests (`pytest` / test suite).
4. If a test fails or an edge-case caller has an incompatible type, **update the plan** to inspect that caller/test before finishing.

## 2. Why static plans aren't enough—adaptive replanning matters
* **Plans are hypotheses, not rigid scripts:** Real tool outputs often reveal surprises—such as a missing file, a permission error, a rate limit, or an extra dependency.
* **Updating the plan on new results:** When step 2 reveals that `fetch_user_v2` returns a different error shape in 4 modules, the agent should revise remaining steps rather than blindly executing an outdated plan.

## 3. Practical guidelines for agent planning
1. **Keep plans concise and actionable:** Concrete, verifiable steps work much better than vague essays (`"Do research"` $\rightarrow$ `"Search runbooks for error code X and check recent deploy logs"`).
2. **Don't over-plan simple tasks:** A single lookup or direct question doesn't need a 10-step plan—planning adds overhead on simple tasks.
3. **Pair plans with execution & stop guardrails:** Even a well-planned agent still needs `max_steps`, budgets, permission checks, and human approval for risky/irreversible actions.

## 4. Practical example: Revising a plan after a failed or partial step
Suppose an agent's plan is:
* `[pending]` Query primary metrics DB for last 7 days of `429` errors.
* `[pending]` Compare against rate-limit config.
* `[pending]` Draft root-cause summary.

If step 1 returns `ConnectionTimeout` on the primary metrics DB, the agent updates its plan:
* `[failed]` Query primary metrics DB (`ConnectionTimeout`).
* `[new]` Check secondary/read replica or recent gateway logs for `429` counts.
* `[pending]` Compare against rate-limit config and summarize findings.

## 5. Planning in Multi-Agent & Orchestrator Workflows
* **Task decomposition:** Planning naturally supports orchestrator-worker setups where a lead agent breaks a goal into sub-tasks and merges worker outputs.
* **Traceability:** Logging plan creation and plan updates helps engineers audit why the agent shifted direction during a run.

## 6. Practical: Lightweight plan tracker with dynamic updates in Python
```python
from dataclasses import dataclass, field
from typing import Literal

StepStatus = Literal["pending", "in_progress", "done", "blocked"]

@dataclass
class PlanStep:
    step_id: str
    description: str
    status: StepStatus = "pending"
    note: str = ""

@dataclass
class TaskPlan:
    goal: str
    steps: list[PlanStep] = field(default_factory=list)

    def add_step_after(self, after_id: str, new_step: PlanStep) -> None:
        for idx, st in enumerate(self.steps):
            if st.step_id == after_id:
                self.steps.insert(idx + 1, new_step)
                return
        self.steps.append(new_step)

    def render(self) -> str:
        lines = [f"Goal: {self.goal}"]
        for s in self.steps:
            suffix = f" — {s.note}" if s.note else ""
            lines.append(f"  [{s.status}] ({s.step_id}) {s.description}{suffix}")
        return "\n".join(lines)

plan = TaskPlan(
    goal="Diagnose checkout timeout spikes",
    steps=[
        PlanStep("s1", "Fetch checkout p99 latency and timeout counts"),
        PlanStep("s2", "Inspect recent deployment and config changes"),
        PlanStep("s3", "Write concise diagnosis and mitigation steps"),
    ],
)

plan.steps[0].status = "blocked"
plan.steps[0].note = "Metrics endpoint timed out"
plan.add_step_after("s1", PlanStep("s1b", "Read gateway error logs for timeout pattern", status="in_progress"))

print(plan.render())
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Once an agent writes a plan, it should never change it | Real tool outputs and errors often require updating or adapting the plan mid-run |
| Every query needs a multi-step plan | Simple queries often run faster and cheaper without multi-step planning overhead |
| Writing a plan guarantees the agent will execute every step accurately | Planning helps organize steps, but execution still depends on good tools, context, guardrails, and evals |
| A vague plan like "Analyze everything thoroughly" is helpful | Concrete, specific sub-steps with clear criteria are much easier to execute and evaluate |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is planning in an AI agent, and why update the plan dynamically?** Planning breaks complex goals into ordered steps to guide multi-step execution; updating the plan dynamically lets the agent adapt when tool outputs, errors, or partial findings change what is needed next.
* **Q2. When can planning hurt latency or cost in an agent system?** On simple, single-step requests where upfront/iterative planning adds extra tokens and model calls without improving outcomes, or when plans become overly verbose/rigid.
* **Q3. How do planning and stop conditions work together?** Planning structures the intended steps, while step limits, budgets, and timeouts prevent the agent from expanding or looping indefinitely even when replanning.
* **Q4. How do you evaluate planning quality in an agent?** Measure end-to-end task completion rate, trajectory efficiency (steps/tokens/cost per successful task), and failure modes on multi-step test cases.

## 9. Test your understanding
1. Why should an agent update its plan when a tool returns an unexpected error or new finding? *(Because earlier assumptions may no longer hold, so remaining steps should adapt to reality.)*
2. Is a vague step like "figure out the issue" or a specific step like "check auth service logs for 401 errors" better? *(The specific, actionable step.)*
3. Can planning replace step limits and budgets? *(No—always enforce hard stop conditions and budgets.)*
4. Does every simple question need an elaborate multi-step plan? *(No.)*

**Key mental model:** Planning gives an agent a structured roadmap for multi-step goals—keep steps concrete, revise the plan when new observations arrive, and bound execution with budgets and limits.
