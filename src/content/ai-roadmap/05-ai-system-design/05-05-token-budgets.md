---
title: "Token Budgets in AI System Design — From Basics to Practical Usage"
order: 505
subsection: "Area 05: AI System Design"
tags: [ai-roadmap, system-design, area-05, concept-05]
---

# Token Budgets in AI System Design — From Basics to Practical Usage

**Token budgets** set explicit **caps/limits on input tokens, output tokens, and/or total token/cost spend**—per request, per agent step/run, per user/tenant, or per time window (such as per minute or per day)—so runaway prompts, huge retrieved contexts, verbose generations, or looping agents cannot blow up latency, overload capacity, or cause surprise bills.

Without token budgets, a single edge case—like a massive document chunk dump, a verbose output request, or a multi-step agent loop—can consume `50,000+` tokens in one shot.

## 1. Real-world example: Capping context, output & per-run agent tokens
Suppose your engineering assistant has an agent and a RAG pipeline:
* **Per-request input budget:** Cap total assembled prompt tokens (e.g., `6,000` tokens—trimming/deduplicating lower-priority context first while preserving system rules and user query).
* **Per-response output budget (`max_tokens`):** Cap generated output tokens (e.g., `800` tokens) so responses stay concise and predictable rather than rambling for thousands of tokens.
* **Per-agent-run / per-tenant budget:** Cap total tokens across all loop iterations of one task (e.g., `20,000` tokens/run) and enforce per-tenant/per-user quotas so one user or runaway task cannot exhaust shared capacity or budget.

## 2. Why token budgets are essential in AI system design
* **Predictable cost & unit economics:** Bounds worst-case token spend per request, per agent workflow, and per customer.
* **Predictable latency & context health:** Prevents giant prompts and long multi-thousand-token generations from causing `p99` latency spikes or context overflow/truncation errors.
* **Multi-tenant fairness:** Protects shared infrastructure and token quotas from a single heavy or misbehaving client/agent loop.

## 3. How to enforce token budgets cleanly in code
1. **Reserve headroom for system rules, query & output:** Don't let retrieved chunks or history eat 100% of the context window leaving zero room for instructions, the user's question, or output generation.
2. **Prioritize what stays when trimming:** Keep core system instructions + active user query first; trim/compact verbose tool outputs, old conversation turns, or lower-ranked extra chunks when approaching the input token budget.
3. **Enforce hard limits in both application logic & API calls:** Pass `max_tokens` / output limits to model calls, check cumulative run tokens inside agent loops, and return clear error/status codes (`429` / budget-exceeded notice) when a user/tenant quota is reached.

## 4. Practical example: Leaving room for output & system instructions
Suppose a model has a `16,000`-token window and you want up to `1,000` output tokens + `800` system/tool tokens:
* Your budget for retrieved evidence + history is at most `~14,200` tokens (and often much smaller—e.g., `3,000–6,000` tokens—for speed, cost, and signal-to-noise).
* Budget allocation per component prevents one source from crowding out everything else.

## 5. Token Budgets in Context Engineering, Agent Loops & Rate Limiting
* **Pairs with `Context Engineering` (`03-14`), `Stop Conditions` (`03-19`), and `Provider Rate Limits` (`05-16`):** Budgets give concrete numbers to context assembly and agent loop termination.

## 6. Practical: Per-request & per-run token budget tracker in Python
```python
from dataclasses import dataclass

@dataclass
class TokenBudgetConfig:
    max_input_tokens_per_call: int = 4000
    max_output_tokens_per_call: int = 800
    max_total_tokens_per_run: int = 12000

@dataclass
class RunTokenTracker:
    config: TokenBudgetConfig
    cumulative_input_tokens: int = 0
    cumulative_output_tokens: int = 0

    @property
    def cumulative_total_tokens(self) -> int:
        return self.cumulative_input_tokens + self.cumulative_output_tokens

    def can_start_call(self, planned_input_tokens: int, planned_output_tokens: int) -> tuple[bool, str]:
        if planned_input_tokens > self.config.max_input_tokens_per_call:
            return False, f"Planned input ({planned_input_tokens}) exceeds per-call input budget ({self.config.max_input_tokens_per_call})."
        if planned_output_tokens > self.config.max_output_tokens_per_call:
            return False, f"Planned output ({planned_output_tokens}) exceeds per-call output budget ({self.config.max_output_tokens_per_call})."
        projected_total = self.cumulative_total_tokens + planned_input_tokens + planned_output_tokens
        if projected_total > self.config.max_total_tokens_per_run:
            return False, f"Projected run tokens ({projected_total}) exceeds per-run budget ({self.config.max_total_tokens_per_run})."
        return True, "Within budget"

    def record_usage(self, actual_input_tokens: int, actual_output_tokens: int) -> None:
        self.cumulative_input_tokens += actual_input_tokens
        self.cumulative_output_tokens += actual_output_tokens

tracker = RunTokenTracker(TokenBudgetConfig(max_input_tokens_per_call=4000, max_output_tokens_per_call=800, max_total_tokens_per_run=6000))
print("Call 1 check:", tracker.can_start_call(2200, 500))
tracker.record_usage(2150, 480)

print("Call 2 check:", tracker.can_start_call(2500, 600))
tracker.record_usage(2400, 550)

print("Call 3 check:", tracker.can_start_call(1500, 400))
print("Run totals:", tracker.cumulative_input_tokens, "in /", tracker.cumulative_output_tokens, "out")
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Setting a token budget only means passing `max_tokens` on output | You also need input context budgets, per-run/loop budgets, and per-user/tenant budgets to control cost and latency |
| If a model supports 128k tokens, you should fill 128k tokens every call | Bigger prompts cost more, run slower, and can add noise—budget context intentionally for your latency, cost, and accuracy targets |
| Token budgets never affect user experience | Cutting context too aggressively can drop relevant info—test budget limits on your eval set and handle budget limits gracefully |
| Token counts and character counts are always identical | Use a real tokenizer or conservative token estimation rather than relying on raw character counts |

## 8. SDE2 / AI engineering interview questions
* **Q1. What are token budgets in AI system design, and at what levels should they be enforced?** Token budgets cap input, output, or total tokens/cost to bound cost, latency, and context size; they can be enforced per model call, per agent run/workflow, per user/tenant, and over time windows (e.g., per minute/day).
* **Q2. Why is a per-run token budget especially important in agentic workflows?** Because multi-step loops, tool calls, and growing conversation/observation history can accumulate tokens across iterations—a per-run budget stops runaway loops or expensive multi-step tasks before cost and latency spike.
* **Q3. How do you decide what to trim when a prompt exceeds its input token budget?** Preserve essential system instructions and the active user query first, then trim/compact lower-priority or redundant items (such as lower-ranked extra chunks, old turns, or verbose raw tool payloads) while verifying quality on evals.
* **Q4. How do token budgets relate to rate limiting and cost optimization?** Token budgets cap token consumption per request/run/tenant to prevent spikes and runaway spend, complementing request/token rate limits and broader cost optimizations like routing, caching, and concise prompts.

## 9. Test your understanding
1. Why set a per-run token budget in addition to per-call `max_tokens`? *(Because multi-step loops or retries can make several calls in one task, accumulating total tokens.)*
2. What happens if retrieved chunks or history consume almost the entire context window with zero output allowance? *(There isn't room left for needed output or system/query context, or requests fail/truncate.)*
3. Should you test token budget trims on your golden dataset? *(Yes—to make sure trimming doesn't hurt accuracy or faithfulness.)*
4. Name two things token budgets help protect in production. *(Predictable cost/spend and bounded latency/context size.)*

**Key mental model:** Token budgets bound cost, latency, and context size across calls, agent runs, and tenants—allocate headroom deliberately and verify quality on evals.
Reply next for the next 5 guides (05-06 Streaming Responses through 05-10 Continuous Batching), or tell me if you'd like a different batch size or topic next.
