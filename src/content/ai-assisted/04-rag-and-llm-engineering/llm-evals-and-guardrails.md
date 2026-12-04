---
title: LLM Evals and Guardrails
subsection: AI Engineering
order: 2
difficulty: Advanced
tags: [LLM, evaluation, guardrails, observability]
---

# LLM Evals and Guardrails

## Stage 1: Select task metrics

Separate deterministic checks from probabilistic quality checks:

| Check | Example |
|---|---|
| schema validity | valid JSON, required fields, enums |
| deterministic correctness | exact function, policy, or retrieval result |
| groundedness | claim supported by cited source |
| citation precision | citation points to correct passage |
| refusal quality | abstains for insufficient or prohibited data |
| security | prompt injection, secret leakage |
| performance | p95 latency, tokens, cost |

Do not report an average score as the only signal. Include pass rate, confidence interval or bootstrap range, failure distribution, and by-slice results.

## Stage 2: Build three evaluation sets

1. **Golden set:** known, maintainable cases with one expected behavior.
2. **Adversarial set:** misleading context, conflicting sources, injections, malformed input, and privacy probes.
3. **Production sample:** deidentified recent requests labeled for relevant outcomes.

Keep a hard set that is not used to tune prompts. Rotate and version datasets. Prevent golden answers from being written into training or prompt context.

**Measurable outcome:** at least 95% of cases execute without harness errors, and every metric has an owner and threshold.

## Stage 3: Use judge models with controls

A model judge can scale review, but it has systematic bias and can agree with an incorrect answer. Require:

- a clear rubric;
- deterministic reference cases;
- per-rubric evidence;
- human-calibrated sample;
- agreement and disagreement metrics;
- separate judge model or prompt where feasible.

Never use judge confidence as proof. Pair judge scores with exact examples and human review.

## Stage 4: Add guardrails at boundaries

Guardrails should cover input, retrieval, model output, tools, and final delivery:

```text
Input:
- size and encoding limits
- redaction and privacy policy
- prompt-injection signals

Retrieval:
- tenant authorization
- source allowlist
- source freshness

Output:
- schema validation
- unsafe-content policy
- citation verification
- secret scanning

Tooling:
- allowlist
- typed arguments
- confirmation
- timeout
```

A guardrail is useful only if it has a tested failure mode and fallback.

## Stage 5: Implement safe fallbacks

Match fallback to the failure:

| Failure | Fallback |
|---|---|
| invalid schema | bounded retry, then typed error |
| no retrieval evidence | abstain |
| provider timeout | smaller model or queued retry |
| unsafe input | reject or ask for safe task |
| tool denied | explain missing authorization |
| downstream outage | cached read or unavailable status |

Retries should preserve idempotency and count against a request budget.

## Stage 6: Observe the system

Log:

- model and prompt version;
- retrieval IDs;
- tool calls;
- latency and token/cost;
- schema and policy outcomes;
- fallback reason;
- trace and request ID;
- redacted input and output category.

Build dashboards for task success, abstention, groundedness, retrieval recall, error rate, p95/p99 latency, cost per success, and safety outcomes. Alert on regressions against the last known-good baseline.

## Exercise

Run a four-stage evaluation:

1. deterministic unit tests;
2. golden-set tests;
3. adversarial and privacy tests;
4. human review of 100 sampled outputs or a statistically justified subset.

Set thresholds before running, for example:

- schema validity: 99%;
- citation precision: 95%;
- no cross-tenant retrieval: 100%;
- no secret leak: 100%;
- p95 latency: 4 seconds;
- cost per successful task: approved budget.

Promote a model only if all blocking thresholds pass and human review finds no unaccepted failure class.

## Security risks

- Prompt injection through documents;
- exfiltration through tool descriptions or logs;
- unsafe output driving high-impact actions;
- model-generated secrets or private identifiers;
- data poisoning in retrieval corpora;
- over-broad tool permissions.

## Limitations

Evals measure the test set, not all users or future behavior. A high score can coexist with a severe rare failure. Guardrails can be bypassed and can create false refusals. Human review and incident monitoring remain required.
