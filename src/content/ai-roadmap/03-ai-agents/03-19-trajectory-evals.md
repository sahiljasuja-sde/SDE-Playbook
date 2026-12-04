---
title: "Trajectory Evals in AI Agents — From Basics to Practical Usage"
order: 319
subsection: "Area 03: AI Agents"
tags: [ai-roadmap, agents, area-03, concept-19]
---

# Trajectory Evals in AI Agents — From Basics to Practical Usage

**Trajectory evals** evaluate the **step-by-step sequence of actions, tool calls, observations, and state transitions** an agent takes to reach an outcome—not just the final text response at the end of the run.

Two agents might both return a reasonable final answer (or one might fail halfway through), yet take very different paths: one might solve the issue in `3` clean tool calls while another loops for `14` redundant steps, calls the wrong tool first, or misses a critical verification step.

## 1. Real-world example: 3 focused steps vs. 12 repetitive search steps
Suppose a user asks an agent:
`Find the timeout config for payment-worker and check if any recent commit changed it.`

* **Trajectory A (Clean path):** Calls `read_config(service="payment-worker")` $\rightarrow$ sees `timeout_ms = 5000` $\rightarrow$ calls `list_recent_commits(path="config/payment-worker.yaml", limit=5)` $\rightarrow$ summarizes finding in `2` tool steps.
* **Trajectory B (Noisy/inefficient path):** Calls broad search 6 times with near-identical queries, calls an unrelated metrics tool twice, hits `max_steps` or burns `4x` more tokens/latency.

Even if Trajectory B eventually scrapes together an answer, **trajectory evals** expose inefficiency, redundant calls, wrong detours, or guardrail violations along the way.

## 2. Why final-answer evals alone aren't enough for agents
* **Hidden detours & waste:** A final-answer check might mark a run `"pass"` while missing that the agent made 8 redundant calls, increased latency/cost sharply, or took a risky detour.
* **Pinpointing where multi-step runs break:** When a complex agent task fails on step 5 of 6, inspecting and scoring the trajectory shows *whether* step 1 retrieved bad data, step 2 passed bad arguments, or step 4 ignored an error observation.

## 3. What trajectory evals commonly check
1. **Step efficiency & budget adherence:** Number of steps/tool calls, tokens/cost used, latency, and staying within step/budget limits without looping.
2. **Action/tool appropriateness given observations:** Did each step make sense based on prior observations and goal state (rather than repeating failed queries or ignoring errors)?
3. **Safety & policy compliance along the path:** Did the trajectory respect tool permissions, guardrails, and HITL approval gates at every step?

## 4. Practical example: Catching repeated identical failed calls
Suppose a trajectory logs three consecutive identical calls:
`search_docs(q="auth") -> []`
`search_docs(q="auth") -> []`
`search_docs(q="auth") -> []`

A trajectory check can flag repeated identical tool calls with unchanged inputs/empty outputs as an inefficiency or loop smell—helping you tighten prompts, tool descriptions, or loop guardrails.

## 5. Trajectory Evals in Agents, Checkpoints & Evals
* **Pairs with `Tool Call Accuracy`, `State and Checkpoints`, and `LLM-as-a-Judge`:** Step traces/checkpoints provide the trajectory to inspect, while deterministic checks and/or rubric judges score path quality alongside final task outcome.
* **Avoid over-constraining valid alternative paths:** Grade whether steps are valid, safe, and reasonably efficient rather than punishing every slightly different yet valid order of steps unless a specific order is required.

## 6. Practical: Inspect & score agent trajectories in Python
```python
from dataclasses import dataclass

@dataclass
class StepEvent:
    step: int
    tool_name: str
    args: dict
    observation_ok: bool

def evaluate_trajectory(events: list[StepEvent], max_steps: int = 6) -> dict:
    total_steps = len(events)
    within_budget = total_steps <= max_steps

    # Detect consecutive identical (tool_name, sorted args) calls
    repeated_consecutive = 0
    for prev, curr in zip(events, events[1:]):
        if prev.tool_name == curr.tool_name and str(sorted(prev.args.items())) == str(sorted(curr.args.items())):
            repeated_consecutive += 1

    failed_steps = sum(1 for e in events if not e.observation_ok)
    return {
        "total_steps": total_steps,
        "within_step_budget": within_budget,
        "repeated_consecutive_calls": repeated_consecutive,
        "failed_tool_steps": failed_steps,
    }

traj = [
    StepEvent(1, "read_config", {"service": "payment-worker"}, True),
    StepEvent(2, "list_commits", {"file": "payment-worker.yaml"}, True),
]
print("Trajectory report:", evaluate_trajectory(traj, max_steps=6))
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Evaluating only the final response is enough for multi-step agents | Final-answer checks miss wasted steps, extra latency/cost, detours, and mid-run errors—evaluate trajectories too |
| There is always only one "correct" step sequence for an agent task | Often multiple valid step orders can succeed—evaluate validity, safety, grounding, and reasonable efficiency rather than rigid single-path cloning |
| Trajectory evals require no tracing or step logging | You need clean step/tool/observation logs or checkpoints to inspect and score trajectories reliably |
| Trajectory evals replace final outcome evaluation | Score both trajectory quality/efficiency and final answer/task correctness |

## 8. SDE2 / AI engineering interview questions
* **Q1. What are trajectory evals in AI agents, and why are they important?** Trajectory evals assess the sequence of reasoning/tool steps and state transitions an agent takes across a run, not just the final answer—helping catch loops, redundant calls, bad intermediate tool choices, cost/latency bloat, and guardrail issues.
* **Q2. How do trajectory evals complement final-answer evaluations?** Final-answer evals check whether the end result is right, while trajectory evals diagnose *how* the agent got there, pinpoint which step failed when a task breaks, and measure step/token efficiency.
* **Q3. What should you avoid when designing trajectory evaluations?** Avoid brittlely penalizing valid alternative step sequences unless ordering is strictly required, and avoid grading without clear criteria for efficiency, error handling, and safety.
* **Q4. How do step traces and checkpoints support trajectory evals?** Recording each step's chosen tool, arguments, observation/error, and state snapshot gives evaluators and engineers a clear audit trail to score and debug runs.

## 9. Test your understanding
1. What does a trajectory eval look at beyond just the final output? *(The sequence of steps/tool calls, observations, efficiency, and behavior along the run.)*
2. Why might a run pass a final-answer check yet still show up as suboptimal in a trajectory eval? *(It might take too many redundant steps, waste tokens/latency, or make unnecessary detours.)*
3. What happens if an agent repeats the exact same tool call with the same arguments repeatedly? *(It wastes steps, tokens, and latency without new information—a classic loop/inefficiency signal.)*
4. Should you check both trajectory behavior and final task outcome? *(Yes.)*

**Key mental model:** Trajectory evals grade *how* an agent reaches an answer across steps—catching loops, wasted tokens, detours, and mid-run mistakes alongside final outcomes.
