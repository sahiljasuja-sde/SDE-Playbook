---
title: Structured Prompts for Architecture and Code
subsection: AI Engineering
order: 1
difficulty: Intermediate
tags: [prompts, architecture, code-review, verification]
---

# Structured Prompts for Architecture and Code

## Why structure matters

Unstructured requests invite broad rewrites and invented assumptions. A useful prompt separates the task, available evidence, constraints, requested decision, and verification method. This also makes failed responses diagnosable: each section can be checked independently.

## Stage 1: Frame the decision

Write down the decision boundary before asking for code:

```text
Goal:
System context:
Required behavior:
Non-goals:
Assumptions that may change:
Decision or deliverable:
Evidence to inspect:
```

For architecture work, include scale targets, latency budgets, consistency needs, availability, threat boundaries, and ownership. For code work, include the public API, callers, configuration, and existing test behavior.

**Checkpoint:** every requirement has an observable consequence. If the prompt asks for “better maintainability,” specify a rule such as lower coupling, a smaller public interface, or fewer shared mutable values.

## Stage 2: Add repository-grounded evidence

Supply exact interfaces or links to relevant files rather than a summary of the whole repository. Ask the model to quote or cite evidence where a claim affects behavior.

```text
Inspect only:
- src/foo/adapter.cpp
- src/foo/adapter_test.cpp
- include/foo/contracts.hpp

Do not change:
- wire formats
- public APIs
- unrelated modules

Preserve these invariants:
- no network call is made in the constructor
- failed operations return the documented error
- ownership follows [existing owner policy]
```

For C++, name the language standard and toolchain, ownership model, ABI constraints, allocation policy, exception policy, and platform assumptions.

## Stage 3: Request alternatives, then choose

Ask for two or three viable approaches before implementation. Require trade-offs, failure modes, migration cost, and evidence for each claim.

```text
Compare:
1. the minimal compatible change
2. a refactor that removes the coupling
3. a larger design if scale is the real constraint

For each option, report:
- behavior changes
- ABI/API impact
- test strategy
- operational risk
- rollback cost
- why you would or would not recommend it
```

**Decision criteria:** choose the smallest change that preserves current contracts, unless a demonstrated constraint requires otherwise. Do not select a framework or rewrite solely because it is current.

## Stage 4: Convert the choice into implementation steps

Require an ordered plan and a stop point after each checkpoint:

1. Add or run a reproduction test.
2. Make the smallest scoped change.
3. Run focused tests and sanitizers.
4. Review the diff for ownership, lifetime, and accidental API changes.
5. Run integration tests and document residual risks.

Prompts should forbid speculative edits: “do not touch unrelated formatting or dependencies.”

## Stage 5: Demand auditable output

```text
Return:
- recommended option and reasons
- assumptions requiring confirmation
- exact files changed
- focused validation commands and outcomes
- tests added or updated
- remaining risks
- commands for a reviewer to reproduce the result
```

An output that says “tests pass” without commands and observed results is insufficient. Ask for unmodified test logs or summarized evidence tied to the environment.

## C++ example prompt

```text
Goal: refactor a C++17 JSON response builder without changing public behavior.

Inspect:
- src/http/response_builder.cpp
- include/http/response_builder.hpp
- tests/http/response_builder_test.cpp

Constraints:
- no external services
- preserve the header-injection prevention
- no heap ownership ambiguity
- preserve binary ABI
- do not upgrade the C++ standard

Tasks:
1. identify the root cause of duplicate headers
2. propose one minimal fix and one alternative
3. implement the selected fix
4. add C++ tests for duplicate, empty, and invalid values
5. list every validation command and result

Stop and ask before changing public headers or build flags.
```

## Exercise

Take a real feature request from your project. Produce a one-page prompt containing requirements, evidence, constraints, two alternatives, decision criteria, and a validation plan. Have another engineer identify missing assumptions.

**Measurable outcome:** a reviewer can reproduce the implementation path, and at least 80% of ambiguities are resolved before code generation.

## Risks and limits

- The model may infer requirements that the codebase does not document.
- A polished architecture can hide expensive migrations or operational dependencies.
- Citing a file does not prove that the cited behavior is correct or complete.
- Prompt structure does not replace threat modeling, testing, or code review.

## Privacy and verification checklist

- Remove credentials, customer records, secrets, and private identifiers.
- Use synthetic reproductions for sensitive defects.
- Confirm generated citations by opening the source.
- Use independent tests for correctness and security-sensitive claims.
- Never treat model-generated code as production-ready without review.
