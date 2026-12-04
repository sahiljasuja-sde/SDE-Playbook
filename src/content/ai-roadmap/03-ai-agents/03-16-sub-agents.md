---
title: "Sub-Agents in AI Agents — From Basics to Practical Usage"
order: 316
subsection: "Area 03: AI Agents"
tags: [ai-roadmap, agents, area-03, concept-16]
---

# Sub-Agents in AI Agents — From Basics to Practical Usage

**Sub-agents** are delegated, scoped worker agents spawned or invoked by a parent/orchestrator agent to handle a **well-defined sub-task**—such as searching docs/code, running focused diagnostics, drafting a section, or checking test/log outputs—and return a concise, structured result back to the parent without polluting the parent's main context window with noisy intermediate steps.

Think of a sub-agent like delegating a focused sub-problem to a specialist helper with its own narrow instructions and toolset while the parent coordinates the overall task.

## 1. Real-world example: Isolating noisy log/search steps inside a sub-agent
Suppose an engineering agent is asked:
`Check why test_checkpoint_restart failed in CI, inspect the relevant C++ files, and propose a fix.`

Without sub-agents, reading 12 files and 400 lines of test output directly into the parent's main message history can quickly bloat the parent's context window. With a **sub-agent**:
1. The **parent agent** delegates `"Find where test_checkpoint_restart fails and summarize the exact assertion and relevant lines"` to a **log/code-search sub-agent**.
2. The **sub-agent** runs its focused search/read tools internally and returns a crisp summary (`failing_test`, `file:line`, `error_summary`) to the parent.
3. The **parent agent** uses that clean summary to reason about the fix and coordinate next steps—keeping the parent's context lean and focused.

## 2. Why sub-agents help—and when to avoid them
* **Context isolation:** Keeps verbose intermediate tool outputs and trial-and-error steps inside the sub-agent instead of cluttering the parent's context window.
* **Focused role & tool scoping:** A sub-agent can get tailored instructions and a narrower set of tools (e.g., read-only search/inspection tools) suited to its sub-task.
* **Trade-offs:** Spawning sub-agents adds orchestration overhead, extra model calls/latency, and potential summarization loss if the sub-agent drops a crucial detail—use them for genuine sub-tasks rather than trivial single tool calls.

## 3. Practical rules for designing reliable sub-agents
1. **Give clear scope & crisp return format:** Tell the sub-agent *exact* sub-goal, boundaries, and what structured findings to return (facts, file paths/IDs, uncertainties)—not vague open-ended prompts.
2. **Enforce step/token budgets on sub-agents too:** Every sub-agent invocation must have its own `max_steps`, token/cost budget, and timeout so a child task cannot hang or overspend.
3. **Pass permissions/constraints cleanly in code:** Enforce user/tenant access controls and tool allow-lists in code; never let sub-agents exceed authorized boundaries.

## 4. Practical example: Sub-agent dropping an important error detail
Suppose a log sub-agent returns `"Logs look fine"` when there was actually a subtle `bit_width` truncation warning on line 88:
* Instructing sub-agents to return **exact identifiers, error codes, file/line numbers, and any uncertainties/warnings** helps prevent key technical facts from getting smoothed away.

## 5. Sub-Agents in Multi-Agent Handoffs, Context Engineering & Evals
* **Sub-agents vs. Handoffs:** Sub-agents often act as delegated workers returning results to a parent/orchestrator, whereas handoffs transfer primary control/flow from one agent to another—both benefit from clear state schemas, bounds, and evals.
* **Trajectory & task evals:** Measure overall task completion, parent token savings vs. extra child tokens, latency, and whether sub-agents return accurate findings.

## 6. Practical: Delegating a bounded sub-agent worker in Python
```python
from dataclasses import dataclass

@dataclass
class SubAgentSpec:
    name: str
    max_steps: int
    allowed_tools: list[str]

@dataclass
class SubAgentResult:
    subagent_name: str
    steps_used: int
    summary: str
    evidence_refs: list[str]

def run_search_subagent(task: str, spec: SubAgentSpec) -> SubAgentResult:
    # Simulated bounded sub-task execution (capped by spec.max_steps)
    steps = min(2, spec.max_steps)
    return SubAgentResult(
        subagent_name=spec.name,
        steps_used=steps,
        summary=f"Completed scoped investigation for '{task}': found mismatch in boundary guard condition.",
        evidence_refs=["src/guard.cpp:42", "tests/test_guard.cpp:19"],
    )

parent_goal = "Investigate and summarize boundary guard failure."
worker_spec = SubAgentSpec(
    name="code_locator_subagent",
    max_steps=4,
    allowed_tools=["search_code", "read_file"],
)

child_res = run_search_subagent("Locate boundary guard failure and line numbers", worker_spec)
print("Sub-agent result:", child_res)
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Sub-agents always reduce total token cost across the entire system | A sub-agent uses its own model calls/tokens; it helps most by isolating context noise and specializing sub-tasks—measure total tokens, latency, and accuracy |
| Sub-agents don't need their own step/token/timeout limits | Always bound sub-agents with explicit step caps, budgets, and timeouts |
| A sub-agent can return arbitrary unverified claims without references | Ask for concrete evidence/IDs/file/line references and note uncertainties |
| Simple single-step tasks need a sub-agent hierarchy | Avoid unnecessary sub-agent overhead on straightforward tasks where a direct tool call or single agent suffices |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is a sub-agent and why use one in an agent architecture?** A sub-agent is a scoped worker agent delegated a specific sub-task by a parent/orchestrator agent; it helps isolate verbose intermediate tool outputs/steps from the parent's context window and specialize instructions/tools for focused sub-tasks.
* **Q2. What are the main trade-offs when delegating work to sub-agents?** Extra model calls, coordination latency, potential information loss when summarizing child findings back to the parent, and added orchestration complexity.
* **Q3. How do you keep sub-agent delegation safe and predictable?** Define crisp sub-task goals and return formats, enforce per-sub-agent step/token/timeout limits, enforce tool/permission boundaries in code, and evaluate end-to-end results.
* **Q4. When would you choose a single agent over spawning sub-agents?** When the task is straightforward, doesn't generate heavy intermediate context noise, or when sub-agent round-trips add latency/cost without improving accuracy.

## 9. Test your understanding
1. What is a key context-engineering benefit of using a sub-agent for log/file exploration? *(It keeps noisy intermediate steps and raw outputs inside the sub-agent rather than bloating the parent's context.)*
2. Should a sub-agent have its own step/budget limits? *(Yes.)*
3. Why ask sub-agents to include concrete references/IDs and note uncertainties? *(To prevent important technical details or caveats from getting lost in summary.)*
4. Should you spawn sub-agents for every simple lookup? *(No—only when delegation genuinely helps and is validated on evals.)*

**Key mental model:** Sub-agents isolate noisy sub-tasks and specialize focused work—keep their scope clear, their budgets bounded, and their returned findings grounded.
