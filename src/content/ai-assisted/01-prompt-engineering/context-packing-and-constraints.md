---
title: Context Packing and Constraints
subsection: AI Engineering
order: 2
difficulty: Intermediate
tags: [context, privacy, prompts, token-budgets]
---

# Context Packing and Constraints

## Stage 1: Define the smallest useful context

Context is evidence, not a dump of every file. Pack items in this priority order:

1. The exact contract or failing behavior.
2. Direct interfaces and callers.
3. Relevant implementation and tests.
4. Build and validation instructions.
5. Architecture constraints and operational policies.

Include long files only when the relevant symbols cannot be isolated. Prefer excerpts that retain declarations and surrounding invariants.

**Measurable outcome:** a normal task prompt is reproducible in one pass and contains no unrelated source.

## Stage 2: Label uncertainty and provenance

Separate facts from assumptions:

```text
Known:
- function foo() returns EACCES for an unreadable file
- tests run under C++17

Assumptions:
- the caller does not retry on EACCES
- this build has no network emulation

Unknown:
- whether another platform has a separate ABI
```

When a fact is disputed, ask the model to inspect the source and state the source location. A model cannot reliably infer repository truth from memory.

## Stage 3: Pack a reviewable prompt

```text
Task:
Relevant symbols:
Known behavior:
Reproduction:
Constraints:
Out of scope:
Validation:
Required response:
Stop conditions:
```

Use stop conditions for security and scope: “stop before changing public headers,” “ask when a migration is needed,” or “do not run commands that alter production.”

## Stage 4: Fit context to budgets

For a bounded context window:

- Start with a symbol index or short architectural summary.
- Add direct implementation excerpts.
- Add one failing test and one nearby passing test.
- Use retrieval for additional evidence rather than preloading a repository.
- Reserve 20–30% of the budget for the model's analysis and patch.
- Split large changes into independent reviewable turns.

**Checkpoint:** if an answer needs evidence not included, it must say so rather than fill the gap with a guess.

## Stage 5: Repeated context and drift

Multi-turn work accumulates stale assumptions. Before implementation, restate:

```text
Persist these decisions:
- C++17
- no public ABI change
- no dependency update
- validate with cmake --build build --target <test>

Re-evaluate the plan if new evidence contradicts an invariant.
Do not repeat already-implemented changes.
```

After long sessions, ask for a diff summary and compare it with the original constraints.

## Exercise: context budget

Given a 2,000-token context budget:

1. Allocate 250 tokens to the goal and constraints.
2. Allocate 600 tokens to contracts and direct callers.
3. Allocate 700 tokens to implementation and test excerpts.
4. Reserve 450 tokens for output and questions.

Time-box the context-packing step to 15 minutes. Ask a reviewer whether omitted files could invalidate the solution. Record a false or missing-context incident.

**Measurable outcome:** the response identifies uncertainty where evidence is missing, and a final diff remains within the scope.

## Privacy controls

- Redact secrets and replace real identifiers with synthetic values.
- Determine the approved AI data boundary before pasting proprietary code.
- Strip logs containing names, tokens, IP addresses, customer data, or internal hostnames.
- Use local or private deployments for regulated material when required.
- Keep a record of what was sent and why.

Privacy is not solved by replacing a secret with `<TOKEN>` when surrounding logs allow reconstruction. Remove the sensitive record or use a synthetic reproduction.

## Security constraints

Model output can contain malicious dependencies, unsafe deserialization, shell injection, or insecure C++ patterns. Never authorize generated commands or code without reviewing:

- process and network access;
- file deletion or overwrite behavior;
- administrative privileges;
- dependency provenance;
- credential handling;
- undefined behavior and lifetime rules.

## Limitations

More context can reduce performance through distraction, stale evidence, or hidden secrets. Context packing cannot cure a poor retrieval system or a missing specification. The model's confidence is not a reliability metric.
