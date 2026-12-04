---
title: "Reflection in AI Agents — From Basics to Practical Usage"
order: 305
subsection: "Area 03: AI Agents"
tags: [ai-roadmap, agents, area-03, concept-05]
---

# Reflection in AI Agents — From Basics to Practical Usage

**Reflection** (self-critique / review) is a loop where an agent **reviews its own output, draft, or trajectory** against requirements, edge cases, or constraints—and **tries again to revise or fix mistakes** before finalizing its response or completing a task.

Instead of shipping the very first draft blindly, a reflection step checks for missing requirements, format errors, logical gaps, or ungrounded claims and refines the output.

## 1. Real-world example: Reviewing a SQL query or summary before returning it
Suppose a user asks an assistant:
`Summarize the incident postmortem in 3 bullet points, include the root cause and mitigation, and cite only facts present in the provided postmortem text.`

First draft might have 5 bullets or mention an ungrounded detail not in the text:
1. **Review / critique pass:** Checks the draft against the rules (`3` bullets? Yes/No. Includes root cause & mitigation? Yes/No. Every claim backed by the postmortem? Check!).
2. **Revision pass:** Trims extra bullets to `3`, removes any ungrounded assumption, and outputs the refined answer.

## 2. Why reflection helps—and when it has diminishing returns
* **Catches avoidable slips:** Formatting mismatches, omitted constraints, or incomplete answers can often be caught and fixed in a quick critique-and-revise pass.
* **Limits & diminishing returns:**
  * **Cost & latency:** Each extra reflection/revision pass adds model calls, tokens, and latency.
  * **Self-critique blind spots:** A model critiquing its own output without external ground truth, tests, or retrieved evidence can still miss factual hallucinations or reinforce its own blind spots. Grounding reflection against **concrete checks** (schemas, retrieved sources, unit tests, rubrics, or a separate check) works far better than vague *"Is this good?"* prompts.

## 3. How to make reflection effective in practice
1. **Give concrete verification criteria:** Check specific rules—schema validity, required fields, word/bullet limits, grounding against retrieved passages, or test pass/fail results.
2. **Cap reflection rounds (typically `1–2` revisions max):** Avoid endless self-editing loops that burn tokens for marginal gains.
3. **Prefer deterministic checks/tools when available:** If code can run unit tests, lint/type checks, or Pydantic schema validation, use those objective signals rather than relying solely on subjective self-review.

## 4. Practical example: Grounding reflection against retrieved context
Suppose a RAG agent writes an answer that mentions a `60-day` refund window, while the retrieved context says `30-day` refund window:
* A grounding check comparing claims against the retrieved chunks spots the contradiction (`60-day` vs. `30-day`) and revises the answer to `30-day` (or abstains if unsupported).

## 5. Reflection in Agents, Evals & Guardrails
* **Distinct from LLM-as-a-Judge evals:** Reflection happens *during* an agent run to improve an output before returning/acting, whereas evals measure overall system quality systematically across a benchmark dataset.
* **Combine with stop conditions:** Always cap reflection iterations and token spend.

## 6. Practical: Bounded critique-and-revise loop with explicit checks in Python
```python
from dataclasses import dataclass

@dataclass
class CheckReport:
    passed: bool
    issues: list[str]

def check_draft_constraints(draft: str, required_terms: list[str], max_words: int) -> CheckReport:
    issues: list[str] = []
    words = draft.split()
    if len(words) > max_words:
        issues.append(f"Too long: {len(words)} words > {max_words} max_words.")
    lower = draft.lower()
    for term in required_terms:
        if term.lower() not in lower:
            issues.append(f"Missing required term: '{term}'.")
    return CheckReport(passed=(len(issues) == 0), issues=issues)

def revise_draft_stub(draft: str, issues: list[str]) -> str:
    # Stand-in for an LLM revision step addressing specific critique issues
    revised = draft
    if any("Missing required term: 'rollback'" in i for i in issues):
        revised += " Include a one-step rollback plan."
    # Trim to fit word limit if needed
    words = revised.split()
    if len(words) > 25:
        revised = " ".join(words[:25])
    return revised

def run_with_bounded_reflection(
    initial_draft: str,
    required_terms: list[str],
    max_words: int = 25,
    max_revisions: int = 2,
) -> dict:
    current = initial_draft
    history = []

    for attempt in range(max_revisions + 1):
        report = check_draft_constraints(current, required_terms, max_words)
        history.append({"attempt": attempt, "passed": report.passed, "issues": report.issues})
        if report.passed or attempt == max_revisions:
            break
        current = revise_draft_stub(current, report.issues)

    return {"final_text": current, "attempts": history}

out = run_with_bounded_reflection(
    initial_draft="Deploy canary to 5% traffic and monitor p95 latency and error rates closely.",
    required_terms=["canary", "rollback"],
    max_words=25,
    max_revisions=2,
)
print("Final text:", out["final_text"])
print("Attempts:", out["attempts"])
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Reflection guarantees 100% factual accuracy | Without external evidence, tools, or tests, a model can still overlook or rationalize factual errors |
| Unlimited reflection rounds always improve quality | Extra rounds cost tokens/latency and can cause over-editing or diminishing returns—cap revisions |
| Subjective self-praise ("Looks great!") is a strong reflection check | Specific, objective criteria (constraints, grounding against context, schemas, tests) are much more useful |
| Reflection replaces systematic offline evaluations | Reflection is a runtime refinement step; offline evals measure reliability across many test cases |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is reflection in an AI agent and how does it work?** Reflection is a self-review and revision step where the agent inspects its own output or trajectory against requirements/criteria and attempts to fix flaws before completing the task.
* **Q2. What are the main limitations and costs of reflection loops?** Added latency and token cost per extra pass, diminishing returns after a couple of iterations, and the risk that self-review without external checks/evidence misses or rationalizes mistakes.
* **Q3. How do you make reflection more reliable in a production agent?** Tie reflection to concrete checks (formatting/schema rules, grounding against retrieved sources, test execution, or explicit constraints) and enforce a strict cap on revision rounds.
* **Q4. How does reflection differ from using an LLM-as-a-Judge in evaluations?** Reflection occurs during task execution to refine a candidate output/action, whereas LLM-as-a-Judge is an evaluation method applied across test datasets to score system outputs systematically.

## 9. Test your understanding
1. What does an agent do during a reflection step? *(Reviews its output/work against criteria and revises to fix issues.)*
2. Why should you cap the number of reflection passes? *(To bound latency and token cost and avoid diminishing returns or loops.)*
3. Does self-reflection without external evidence/tools guarantee zero hallucinations? *(No—grounding, tools/tests, and evals remain essential.)*
4. Are concrete constraint/grounding checks better than vague "check if good" prompts? *(Yes.)*

**Key mental model:** Reflection lets an agent catch and fix avoidable flaws before finishing—keep checks concrete, cap revision rounds, and pair with deterministic tools and evals.
Reply next to get the next 5 extra-detailed Markdown guides for Area 03 (AI Agents — Concepts 03-06 Short-term Memory through 03-10 Agent Skills), or tell me which concept or area you want next.
