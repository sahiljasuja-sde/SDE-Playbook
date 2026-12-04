---
title: "Short-Term Memory in AI Agents — From Basics to Practical Usage"
order: 306
subsection: "Area 03: AI Agents"
tags: [ai-roadmap, agents, area-03, concept-06]
---

# Short-Term Memory in AI Agents — From Basics to Practical Usage

**Short-term memory** (working memory / in-context state) is the information an AI agent holds directly inside its **current active context/session**—such as the ongoing conversation turns, recent tool calls, observed outputs, and active task notes—so it can maintain coherence across steps within a run or session.

Unlike persistent storage outside the prompt, short-term memory is immediately visible to the model on the next step, but is bounded by the **context window** and decays or overflows if left unmanaged.

## 1. Real-world example: Resolving a multi-step debugging session
Suppose a developer is debugging an API timeout with an agent over several turns:
* **Turn 1 (User):** `"Check latency and error logs for /v1/checkout over the last 30 minutes."`
* **Turn 2 (Agent calls tool & observes):** `p99=1,420ms`, `504 Gateway Timeout` spiking on `payment-auth-svc`.
* **Turn 3 (User):** `"Okay, check the recent config changes on that service."`

Because **short-term memory** holds `payment-auth-svc` and the `504` timeout context from earlier in the active session, the agent knows *which* service `"that service"` refers to without needing the user to restate the full incident every turn.

## 2. Why short-term memory is essential—and why it has limits
* **Immediate continuity:** Keeps track of intermediate findings, partial results, constraints, and recent tool outputs during a multi-step loop.
* **Context window pressure:** Every message and verbose tool payload eats tokens from the finite context window—increasing cost and latency on every subsequent turn and risking truncation or distraction if noisy.

## 3. How short-term memory works in practice
1. **Active message/event buffer:** Holds system/developer instructions, recent user/assistant turns, and recent tool observations for the active run/session.
2. **State/scratchpad variables:** Stores current step progress, collected facts, or pending questions in a structured state object alongside or inside context.
3. **Window management:** As turns accumulate, older or verbose tool outputs are trimmed, compacted/summarized, or moved to external/long-term storage so critical working context stays clear.

## 4. Practical example: Verbose JSON tool dumps filling short-term memory
Suppose a log-search tool returns `4,500` tokens of raw JSON stack traces on Step 1, and the agent runs `6` more steps:
* Keeping raw `4,500`-token stack traces verbatim in short-term memory on every remaining step wastes thousands of input tokens and pushes earlier instructions/findings out of focus.
* Extracting key facts (`error_code`, `failing_module`, `line_number`) into concise working state keeps short-term memory sharp and economical.

## 5. Short-term memory in Agents, Checkpoints & Context Engineering
* **Short-term vs. Long-term memory:** Short-term memory is active working context for the current task/session; long-term memory persists facts/preferences externally across sessions and retrieves them selectively.
* **Checkpoints:** Saving short-term/graph state at step boundaries lets a paused or crashed agent resume without losing in-flight progress.

## 6. Practical: Manage a bounded short-term working window in Python
```python
from dataclasses import dataclass, field

@dataclass
class ShortTermMemory:
    max_recent_turns: int = 6
    scratchpad: dict[str, str] = field(default_factory=dict)
    turns: list[dict[str, str]] = field(default_factory=list)

    def add_turn(self, role: str, content: str) -> None:
        self.turns.append({"role": role, "content": content})
        if len(self.turns) > self.max_recent_turns:
            self.turns = self.turns[-self.max_recent_turns :]

    def set_fact(self, key: str, value: str) -> None:
        self.scratchpad[key] = value

    def build_context_view(self) -> str:
        facts = "\n".join(f"- {k}: {v}" for k, v in self.scratchpad.items()) or "- none"
        convo = "\n".join(f"{t['role'].upper()}: {t['content']}" for t in self.turns)
        return f"Working Facts:\n{facts}\n\nRecent Turns:\n{convo}"

stm = ShortTermMemory(max_recent_turns=4)
stm.set_fact("target_service", "payment-auth-svc")
stm.set_fact("observed_error", "HTTP 504 timeout")
stm.add_turn("user", "Why did /v1/checkout spike on 504s?")
stm.add_turn("assistant", "Checked payment-auth-svc; p99 jumped to 1.4s.")
stm.add_turn("user", "What changed on that service today?")

print(stm.build_context_view())
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Short-term memory has unlimited capacity | It is bounded by the model's context window and practical token/cost/latency budgets |
| Short-term memory persists automatically across separate user sessions/restarts | Active context is ephemeral unless persisted via checkpoints or written to long-term memory |
| Keeping every raw tool output verbatim forever is ideal | Verbose tool payloads bloat context, raise cost, and can crowd out relevant information |
| Short-term memory replaces access control or permission checks | Sensitive data placed into context is visible to that model call—redact PII and enforce access rules upstream |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is short-term memory in an AI agent?** It is the active working context held during a task or session—such as recent conversation turns, tool outputs, and current working state—that guides immediate reasoning and next actions.
* **Q2. How does short-term memory differ from long-term memory?** Short-term memory covers immediate in-session/in-run working context within the context budget, whereas long-term memory stores durable information outside the context window (in databases, files, or vector stores) to recall across sessions/tasks.
* **Q3. What happens if short-term memory grows unchecked across a long conversation or loop?** It can hit context-window limits, increase per-turn token cost and latency, and dilute attention with stale or noisy details—requiring trimming, compaction, or external state storage.
* **Q4. Why summarize or extract key facts from large tool outputs in short-term memory?** So later steps retain essential findings/identifiers without carrying massive raw payloads on every subsequent model call.

## 9. Test your understanding
1. Where does short-term memory live during an active turn? *(In the agent's current working context / active session state.)*
2. What is a major risk of leaving huge tool outputs in short-term memory across many steps? *(Context bloat, higher token cost/latency, and potential noise or truncation.)*
3. Does short-term memory survive across separate sessions without external persistence/long-term memory? *(No.)*
4. How do you keep short-term memory usable in long sessions? *(Trim old turns, compact/summarize history, and keep focused working facts.)*

**Key mental model:** Short-term memory is your agent's immediate in-context workbench—keep it focused, bounded, and clean so every step has high-signal context without context bloat.
