---
title: "The Agent Loop in AI Agents — From Basics to Practical Usage"
order: 302
subsection: "Area 03: AI Agents"
tags: [ai-roadmap, agents, area-03, concept-02]
---

# The Agent Loop in AI Agents — From Basics to Practical Usage

**The agent loop** is the iterative control cycle in which an LLM-powered system **thinks/decides**, **calls a tool** (or takes an action), **observes/reads the tool result**, updates its working state, and **repeats** until the task is complete—or a stop condition (step limit, budget, timeout, or error/approval halt) is reached.

Unlike a single `prompt -> response` call, an agent loop lets the system gather information step by step, react to real outputs/errors, and converge on a solution over multiple turns.

## 1. Real-world example: Diagnosing a failing health check & config mismatch
Suppose a user asks an ops assistant:
`Why is the checkout-worker container failing readiness checks in staging, and what setting fixes it?`

A single-shot prompt wouldn't have live cluster state. In an **agent loop**:
* **Iteration 1:** Model sees the goal and calls `get_pod_events(env="staging", app="checkout-worker")`. Tool returns: `Readiness probe failed: HTTP probe failed with statuscode: 503`.
* **Iteration 2:** Model reads `503` and calls `get_service_env(app="checkout-worker", env="staging")`. Tool returns: `AUTH_JWKS_URL="https://auth-stg.internal/jwks.json"` (while logs show DNS resolution failure for `auth-stg.internal`).
* **Iteration 3:** Model checks `check_dns(host="auth-stg.internal")` (or verifies internal host config), sees the domain mismatch, and now has enough verified evidence to exit the loop and give a clear root cause + fix.

## 2. Why an agent loop matters for multi-step tasks
* **Dynamic discovery:** Often you don't know all needed inputs upfront—step 1's output tells you what to inspect in step 2.
* **Error recovery:** If a query returns empty results or a bad parameter error, the loop lets the model adjust arguments or try a complementary search instead of failing on turn 1.

## 3. Core stages & safety controls of an agent loop
Every production agent loop needs clear mechanics and hard boundaries:
1. **State & message history:** Tracks the user goal, prior assistant messages/tool calls, tool outputs, and any intermediate notes/plan.
2. **Decision step (LLM call):** Chooses the next tool call(s) or produces the final answer.
3. **Tool execution & observation:** Runs approved tools, captures results/errors, and appends observations.
4. **Termination / stop conditions:** Exits cleanly when the task is done—or halts safely when hitting `max_steps`, `max_tokens`/`cost_budget`, `timeout_seconds`, or a `human_approval_required` pause.

## 4. Practical example: Preventing a runaway loop on "no results found"
Suppose a search tool returns `[]` (no matching docs) on attempt 1:
* Without a **step limit** and **stop/fallback rule**, a poorly tuned loop might repeat nearly identical searches 20 times, burning tokens and latency while timing out the user.
* With `max_steps = 5` and a clear fallback instruction (*"If 2 targeted searches yield no results, stop searching and state what is missing rather than repeating identical queries"*), the loop stays bounded, fast, and predictable.

## 5. The Agent Loop in Memory, Evals & Security
* **Context growth across steps:** Every tool call and verbose JSON payload adds to context—pair loops with context engineering/compaction so prompts don't bloat or hit context limits.
* **Trajectory & safety checks:** Audit every loop iteration (`Trajectory Evals`, audit logs), enforce permissions on every tool call, and pause for human approval before irreversible actions.

## 6. Practical: Build a bounded agent loop with step limit & budget in Python
```python
from dataclasses import dataclass, field

@dataclass
class LoopConfig:
    max_steps: int = 5
    max_tokens_budget: int = 12_000
    tokens_per_step_est: int = 1_800

@dataclass
class AgentRunState:
    goal: str
    step: int = 0
    tokens_used: int = 0
    observations: list[str] = field(default_factory=list)
    done: bool = False
    final_answer: str = ""

def fake_planner_step(state: AgentRunState) -> tuple[str, dict | None, str | None]:
    """Returns (action_type, tool_call_dict_or_None, final_text_or_None)."""
    if state.step == 1:
        return ("tool", {"name": "read_metric", "args": {"metric": "p95_latency_ms"}}, None)
    if state.step == 2:
        return ("tool", {"name": "read_deploy_log", "args": {"limit": 5}}, None)
    return (
        "finish",
        None,
        "p95 latency rose after the latest config rollout; check recent config diff and roll back if needed.",
    )

def execute_tool(call: dict) -> str:
    if call["name"] == "read_metric":
        return "p95_latency_ms=840ms (baseline=180ms)"
    if call["name"] == "read_deploy_log":
        return "Last change: updated connection_pool_max from 50 to 5"
    return "Unknown tool"

def run_agent_loop(goal: str, cfg: LoopConfig) -> AgentRunState:
    state = AgentRunState(goal=goal)

    while not state.done:
        if state.step >= cfg.max_steps:
            state.final_answer = "Stopped: reached maximum step limit before completion."
            break
        if state.tokens_used + cfg.tokens_per_step_est > cfg.max_tokens_budget:
            state.final_answer = "Stopped: reached token budget limit."
            break

        state.step += 1
        state.tokens_used += cfg.tokens_per_step_est

        kind, tool_call, answer = fake_planner_step(state)
        if kind == "tool" and tool_call:
            obs = execute_tool(tool_call)
            state.observations.append(f"Step {state.step} [{tool_call['name']}]: {obs}")
        elif kind == "finish":
            state.done = True
            state.final_answer = answer or "Completed."

    return state

result = run_agent_loop("Investigate p95 latency spike.", LoopConfig(max_steps=5))
print("Steps taken:", result.step)
print("Observations:", result.observations)
print("Final answer:", result.final_answer)
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| An agent loop is just one LLM call with a fancy prompt | An agent loop executes iterative steps—calling tools, observing results/errors, and updating state until done or stopped |
| Every task needs a multi-step agent loop | Simple single-step Q&A or extraction is often faster, cheaper, and more predictable without a loop |
| Agent loops will naturally stop on their own without limits | Always enforce hard stop conditions (`max_steps`, token/cost budgets, timeouts) in code |
| Tool outputs never need context management in long loops | Large or repeated tool outputs can bloat context quickly—trim, summarize, or compact history |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is the agent loop and how does it differ from a single LLM request?** The agent loop repeatedly alternates between model reasoning/tool selection, tool execution, and observing results until the task completes or a stop condition triggers, whereas a single request performs one input-to-output pass.
* **Q2. Why are stop conditions (step limits, budgets, timeouts) mandatory in an agent loop?** They bound worst-case latency and token spend, prevent infinite or stuck loops on ambiguous/missing data, and keep system behavior predictable under load or errors.
* **Q3. How do you debug an agent that gets stuck or takes too many steps?** Inspect step-by-step traces/observations, check whether tool descriptions or error messages are unclear, add loop/repetition guardrails, and test against trajectory and task-completion evals.
* **Q4. How does tool output affect context window usage across loop iterations?** Each step appends tool calls and results to the working context, so verbose payloads can quickly consume context budget and increase per-step input tokens unless managed or compacted.

## 9. Test your understanding
1. What are the core repeating actions in an agent loop? *(Think/decide $\rightarrow$ call tool $\rightarrow$ observe result/update state $\rightarrow$ repeat until done or stopped.)*
2. Name two stop conditions you should always configure for an agent loop. *(Examples: maximum step count, token/cost budget, or timeout.)*
3. Should you use a multi-step agent loop for every trivial question? *(No—use the simplest architecture that solves the task reliably.)*
4. Why can long tool outputs hurt multi-step loops? *(They increase context token usage, cost, and latency on every subsequent step.)*

**Key mental model:** The agent loop turns an LLM into an iterative problem-solver over tools and observations—always bound it with explicit stop conditions, budgets, validation, and tracing.
