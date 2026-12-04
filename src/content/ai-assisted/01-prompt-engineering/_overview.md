---
title: Prompt Engineering
subsection: AI Engineering
order: 1
difficulty: Intermediate
tags: [prompts, context, architecture, code]
---

# Prompt Engineering for Engineering Work

Good prompts are work specifications, not magic phrases. This track teaches you to define an objective, provide only relevant evidence, constrain behavior, require reproducible outputs, and verify claims against the repository and runtime.

## Learning path

1. **Structured prompts for architecture and code** — turn ambiguity into reviewable decisions and implementation plans.
2. **Context packing and constraints** — keep prompts relevant, bounded, private, and within the model's context limit.

## Outcomes

At the end, you should be able to:

- Convert a feature request or defect into an evidence-backed prompt.
- Specify files, interfaces, invariants, prohibited changes, and validation commands.
- Compare at least two solution alternatives with explicit trade-offs.
- Catch unsupported assumptions and reject results that lack verification.
- Redact secrets and minimize sensitive data sent to an AI service.

## Working definition

Treat the model as a fast, probabilistic collaborator. The final output is not accepted until a human and automated checks establish that it satisfies the actual system constraints.
