---
title: "CI/CD for AI in Deployment & Ops — From Basics to Practical Usage"
order: 708
subsection: "Area 07: Deployment and Operations"
tags: [ai-roadmap, deployment, area-07, concept-08]
---

# CI/CD for AI in Deployment & Ops — From Basics to Practical Usage

**CI/CD for AI** extends standard Continuous Integration and Continuous Deployment pipelines to **automate code/config/prompt/pipeline checks, unit & integration tests, security/secret checks, and offline AI evaluation gates before building, staging, or rolling out changes**—so regressions in logic, schemas, retrieval, guardrails, or model/prompt behavior are caught early before reaching production.

Standard software CI/CD checks whether code compiles and unit tests pass, which is necessary—but **AI systems also need automated evaluation and safety/schema checks** because prompt, retrieval, guardrail, or model changes can break behavior even when syntax and unit tests are green.

## 1. Real-world example: Gating a PR or release with tests + AI evals
Suppose an engineer opens a pull request or release candidate modifying prompt templates, retrieval/reranking logic, tool schemas, or guardrail rules:
* **Without AI-aware CI/CD:** Unit tests pass, and the change ships straight to production—only for users to hit broken JSON schemas, dropped grounding/citations, or a prompt-injection regression.
* **With CI/CD for AI:**
  1. **CI (on PR / build):** Runs lint/type/unit tests, schema/config validation, secret/security checks, and a fast/targeted **offline evaluation suite** (checking core task accuracy, grounding/faithfulness, tool selection, and guardrail/injection cases).
  2. **CD (to staging $\rightarrow$ canary $\rightarrow$ prod):** Builds versioned artifacts, deploys to staging for integration/load/eval checks, and rolls out to production via **canary / zero-downtime** steps with rollback ready if metrics regress.

## 2. Why CI/CD for AI adds evaluation & artifact versioning to classic CI/CD
* **Behavior can drift without syntax errors:** Changing a system prompt, chunking parameter, reranker threshold, or model version can shift outputs or token usage even when all traditional unit tests pass.
* **Reproducibility & fast rollback:** Tagging builds/configs/eval results lets you trace *which* code, prompt, retrieval config, and model version produced a result—and roll back quickly if needed.

## 3. Practical rules for CI/CD in AI engineering
1. **Run fast deterministic checks + targeted evals in CI:** Keep PR checks fast and reliable (lint, unit tests, schema checks, secret scan, and a curated eval slice), and run broader/heavier evals on release/staging branches.
2. **Gate releases on concrete thresholds (quality, safety & latency):** Block or flag promotion if key metrics regress past agreed thresholds on your golden/adversarial eval set.
3. **Version artifacts & keep rollbacks straightforward:** Track versioned images, configs, and eval baselines so every release is auditable and reversible.

## 4. Practical example: Catching a guardrail regression in CI before merge
Suppose a prompt edit accidentally weakens a refusal or output-schema rule:
* Running an automated adversarial/schema eval suite in CI catches the regression on the pull request before it ever reaches staging or production.

## 5. CI/CD for AI in Eval-Driven Updates, Canary Deployments & Zero-Downtime Rollouts
* **Pairs with `Eval-Driven Updates` (`04-12`), `Canary Deployments` (`07-04`), `Zero-Downtime Rollouts` (`07-05`), and `Model Supply Chain` (`06-19`):** Automates the quality and deployment gates that keep AI releases safe.

## 6. Practical: CI/CD release-gate evaluator in Python
```python
from dataclasses import dataclass

@dataclass
class CiEvalReport:
    unit_tests_passed: bool
    security_checks_passed: bool
    grounding_score: float
    min_grounding_threshold: float
    injection_block_rate: float
    min_injection_block_threshold: float
    p95_latency_ms: float
    max_p95_latency_ms: float

def evaluate_ci_release_gate(report: CiEvalReport) -> dict:
    failures: list[str] = []
    if not report.unit_tests_passed:
        failures.append("Unit tests failed.")
    if not report.security_checks_passed:
        failures.append("Security/secret checks failed.")
    if report.grounding_score < report.min_grounding_threshold:
        failures.append(f"Grounding {report.grounding_score:.2f} < threshold {report.min_grounding_threshold:.2f}.")
    if report.injection_block_rate < report.min_injection_block_threshold:
        failures.append(f"Injection block rate {report.injection_block_rate:.2f} < threshold {report.min_injection_block_threshold:.2f}.")
    if report.p95_latency_ms > report.max_p95_latency_ms:
        failures.append(f"p95 latency {report.p95_latency_ms:.0f}ms > cap {report.max_p95_latency_ms:.0f}ms.")

    return {
        "promote": len(failures) == 0,
        "failures": failures,
    }

passing_report = CiEvalReport(
    unit_tests_passed=True,
    security_checks_passed=True,
    grounding_score=0.92,
    min_grounding_threshold=0.85,
    injection_block_rate=0.98,
    min_injection_block_threshold=0.95,
    p95_latency_ms=1150.0,
    max_p95_latency_ms=1500.0,
)
print("CI release gate:", evaluate_ci_release_gate(passing_report))
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Passing unit tests and linting is enough for CI/CD on an AI app | Also run automated golden/adversarial evals, schema/config checks, and security checks so behavioral or safety regressions don't slip through |
| Every single pull request must run a 2-hour expensive LLM eval suite | Use fast deterministic checks + targeted/curated evals on PRs, and run broader/heavier eval suites on release/staging pipelines |
| CI/CD eliminates the need for staging, canary rollouts, or production monitoring | CI/CD is the automation pipeline—still test in staging, roll out safely (e.g., canary/zero-downtime), and monitor live traffic |
| Prompt and retrieval config changes don't need CI/CD or version tracking | Treat prompt, retrieval, tool-schema, and guardrail changes with version control, review, and eval checks just like code |

## 8. SDE2 / AI engineering interview questions
* **Q1. How does CI/CD for an AI application differ from traditional software CI/CD?** Traditional CI/CD focuses mainly on compilation, linting, unit/integration tests, packaging, and deployment; AI CI/CD adds **automated evaluation gates** (on golden and adversarial datasets for accuracy, grounding/faithfulness, tool behavior, safety/injection resistance, and latency/cost), schema/prompt/config checks, and model/artifact version tracking because output quality and behavior can degrade even when code compiles and unit tests pass.
* **Q2. How do you keep CI fast for developers while still getting meaningful AI evaluation coverage?** Run fast unit tests, schema/config validation, secret/security checks, and a concise/curated golden + adversarial eval subset on PRs, while running larger/deeper eval suites, load/staging checks, and canary rollouts on merge/release candidates.
* **Q3. What happens when an automated eval gate fails during CI/CD?** Block automatic promotion to production, surface clear failure metrics/examples to the developer so they can inspect what regressed (e.g., a specific prompt, retrieval slice, or guardrail case), and require fixing or intentionally reviewing/updating baselines before shipping.
* **Q4. Why version prompts, retrieval configs, and model versions alongside code in CI/CD?** It makes releases reproducible, lets you correlate quality/latency/cost shifts with specific changes, and enables fast, reliable rollbacks when something goes wrong.

## 9. Test your understanding
1. Why isn't "unit tests green" alone sufficient as a release gate for an AI application? *(Because prompt, retrieval, guardrail, or model changes can degrade answer quality, grounding, safety, or latency/cost without breaking syntax or basic unit tests.)*
2. Name two checks that belong in a CI/CD pipeline for an AI system. *(Examples: unit/integration tests, secret/security checks, schema/config validation, or automated golden/adversarial eval gates.)*
3. Why run a fast/targeted eval slice on PRs and heavier evals on release/staging? *(To keep developer feedback loops fast while still catching regressions before production.)*
4. Why keep versioned artifacts and clear rollback paths? *(For reproducibility, root-cause tracing, and fast recovery if a release regresses.)*

**Key mental model:** Pair classic CI/CD checks with automated AI evaluation and security gates—keeping PR checks fast, versioning changes cleanly, and gating rollouts on measurable thresholds.
