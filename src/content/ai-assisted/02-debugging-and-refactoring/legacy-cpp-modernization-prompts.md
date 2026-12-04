---
title: Legacy C++ Modernization Prompts
subsection: AI Engineering
order: 2
difficulty: Advanced
tags: [C++, modernization, C++17, migration, ABI]
---

# Legacy C++ Modernization Prompts

This guide covers incremental modernization of C++ code. Examples use C++ only. Do not request broad rewrites or simultaneous language, build-system, ABI, and algorithm changes.

## Stage 1: Establish compatibility constraints

Create a baseline document:

- supported C++ standard;
- compilers and architectures;
- public headers and ABI checks;
- exception and RTTI policy;
- allocation and ownership conventions;
- threading model;
- build, test, benchmark, and sanitizer commands.

Prompt:

```text
Inventory this C++ module for modernization opportunities.
Report each item with:
- evidence
- compatibility risk
- behavioral risk
- test needed
- smallest migration step
Do not edit or infer an ABI policy.
```

**Checkpoint:** the baseline build and focused tests run on the unmodified branch.

## Stage 2: Prioritize safely

Rank work by leverage and reversibility:

| Category | Lower risk | Higher risk |
|---|---|---|
| Syntax | `typedef` to alias | changing overload resolution |
| Ownership | isolated `std::unique_ptr` | shared ownership or lifetime across ABI |
| Containers | local vector conversion | custom allocator semantics |
| Iteration | range-based loops | iterator invalidation changes |
| Concurrency | data-structure isolation | lock ordering or atomics |

Require a compatibility test and rollback for every risky category.

## Stage 3: Modernize one seam

Example prompt:

```text
Goal: replace raw new/delete in src/cache/item.cpp and related tests.

Constraints:
- C++17
- preserve public include/cache/item.hpp unchanged
- no change to allocation count that is observable externally
- no new public dependency
- keep the patch reversible

Evidence:
- ownership diagrams
- failing lifetime test, if one exists

Plan:
1. identify each owner and alias
2. add a lifetime regression test
3. replace implementation ownership only
4. run unit tests and AddressSanitizer
5. report remaining raw ownership
```

## Stage 4: Migrate constructs incrementally

Examples of bounded migrations:

- `nullptr` conversions in a private implementation;
- `std::unique_ptr` for a single clear owner;
- `std::string_view` only where lifetime and null-termination are well defined;
- `enum class` in a private, unexported API;
- `std::optional` where the API can document the no-value state;
- range-based loops without changing evaluation or mutation semantics.

Do not combine a container migration with ownership migration and an algorithm rewrite. Each has separate failure modes.

**Measurable outcome:** each commit/patch passes baseline tests and one new compatibility or lifetime test.

## Stage 5: ABI and API verification

Before changing public headers, define:

- symbol names and mangling;
- layout and padding;
- virtual table assumptions;
- calling convention;
- exception boundary;
- export macros;
- binary compatibility tool and baseline.

Where ABI changes are forbidden, keep a wrapper or deprecate the public header. Ask the model to identify ABI-sensitive changes, but verify with compiler and binary tooling.

## Stage 6: Benchmark

Use a benchmark for changes that may affect allocation or cache behavior:

```text
Record p50/p95 for:
- startup
- steady-state throughput
- maximum resident memory
- allocation count
- lock wait
```

Compare against the unmodified binary on the same machine. A 2–5% benchmark fluctuation is not enough to declare performance improvement or regression.

## C++ modernization exercise

Choose one local C++ module. Deliver:

1. an inventory of ownership, casts, macros, and unsafe containers;
2. a risk-ranked migration table;
3. a first patch limited to private code;
4. C++ unit tests and sanitizer commands;
5. an ABI impact statement;
6. a benchmark or explicit reason no benchmark is meaningful.

**Exit criteria:** at least three issues are fixed with evidence, no public ABI changed, and no generated rewrite exceeds the approved module boundary.

## Security and correctness risks

- Replacing `delete` with smart pointers can hide alias ownership bugs.
- `std::span` and `string_view` require clear lifetime contracts.
- Converting C-style casts can change overload or type behavior.
- Modern syntax does not remove undefined behavior.
- Automated changes can alter operator precedence or overload resolution.
- Third-party dependencies may have a security or ABI impact.

## Verification checklist

- build under every supported compiler;
- run unit and integration tests;
- run sanitizers with supported configurations;
- compare diagnostics and warnings;
- inspect the generated diff;
- check ABI on the approved baseline;
- benchmark representative workloads;
- document unresolved legacy hazards.
