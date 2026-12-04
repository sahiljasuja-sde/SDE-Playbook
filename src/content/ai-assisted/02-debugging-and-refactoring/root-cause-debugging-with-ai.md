---
title: Root-Cause Debugging with AI
subsection: AI Engineering
order: 1
difficulty: Advanced
tags: [debugging, reproduction, tests, verification]
---

# Root-Cause Debugging with AI

## Stage 1: Capture a reproducible baseline

Record:

- exact software and toolchain versions;
- platform, architecture, and configuration;
- input or trigger;
- observed and expected output;
- frequency and environmental conditions;
- relevant logs, with secrets removed.

```text
Bug:
Expected:
Actual:
Trigger:
Frequency:
Minimal reproduction:
Build command:
Test command:
Known unchanged behavior:
```

**Checkpoint:** a colleague can reproduce or disprove the report with no AI interaction.

## Stage 2: Separate layers

Ask the model to classify evidence rather than propose fixes:

| Question | Evidence |
|---|---|
| Where does behavior diverge? | failing assertion, trace, or output |
| Which state differs? | snapshot or debugger state |
| Which boundary crosses? | API, process, network, or ABI |
| What changed? | commits, configuration, dependencies |
| What invariants hold? | tests or runtime checks |

Do not call the first plausible stack frame the root cause. Trace the causal chain to a condition that explains the trigger.

## Stage 3: Rank hypotheses

Require a table:

```text
Hypothesis
Evidence for
Evidence against
Cheapest discriminating test
Expected result
Risk of false conclusion
```

Test one hypothesis at a time. In C++, consider lifetime, aliasing, initialization, integer conversion, undefined behavior, thread synchronization, and external API contracts.

## Stage 4: Instrument and reproduce

Use logging or assertions with narrowly controlled behavior. Record:

- a passing baseline;
- the failing case;
- at least one near miss;
- the state immediately before and after failure.

For C++, run AddressSanitizer and UndefinedBehaviorSanitizer when the build permits. For concurrency, use a repeatable stress harness, ThreadSanitizer where supported, and bounded scheduling; never rely on timing alone.

**Measurable outcome:** one test fails for the defect and at least one adjacent test passes.

## Stage 5: Make the minimum fix

Prompt:

```text
Diagnose only; do not edit yet.
For the top hypothesis, propose the smallest change.
List which behavior may change.
Add a regression test that would fail before the fix.
Preserve ABI and public APIs unless explicitly approved.
Stop if the evidence does not distinguish the hypothesis.
```

After implementation, examine the diff for accidental scope. Run the focused test, adjacent tests, sanitizers, and the relevant integration suite.

## Stage 6: Determine when a fix is complete

Completion requires:

- reproduction turns green;
- near-miss cases remain green;
- the causal mechanism is documented;
- the fix does not simply hide the error;
- rollback is understood;
- monitoring or diagnostics cover recurrence.

## C++ debugging exercise

Create a C++ harness where a vector or buffer is used after a scope-changing ownership operation. Record baseline behavior, identify lifetime evidence, then add:

- a unit test using the public API;
- AddressSanitizer validation;
- an ownership or lifetime assertion;
- a diff review for iterator and pointer invalidation.

Do not weaken the test to accept the crash.

## Risks

- AI may confuse a stack trace location with causation.
- Sanitizers and release builds can behave differently.
- Passing tests do not prove absence of undefined behavior.
- A log may omit the first failing state.
- Generated instrumentation can alter timing and masks a race.

## Decision criteria

Stop investigating when two hypotheses remain indistinguishable and collect more evidence. Stop patching after two failed hypotheses and return to the reproduction or boundary analysis. Escalate to a domain owner for concurrency, ABI, security, or data-corruption defects.

## Privacy

Redact source, logs, and crash dumps that contain secrets or user data. Prefer synthetic crashes and approved test fixtures. Verify that copied stack traces do not expose customer identifiers or private repository information.
