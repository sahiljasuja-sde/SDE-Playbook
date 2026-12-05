---
title: The 5-Step Universal DP Framework
order: 1000
difficulty: Concept
tags: [dsa, cpp, dp-roadmap, dynamic-programming, framework]
subsection: "Dynamic Programming - Foundations: The Universal DP Framework"
---

# The 5-Step Universal Dynamic Programming Framework

Dynamic Programming is **Recursion with Overlapping Subproblems + Storage (Memoization / Tabulation)**. Apply this 5-step checklist systematically to every DP problem before writing code:

---

## 1. State Definition

Identify the **minimal parameters** that uniquely specify a subproblem so that future decisions depend *only* on the current state, not on the specific path taken to reach it:
- **1D Prefix / Suffix:** `dp[i]` = optimal answer for prefix `0..i` (e.g., max loot up to house `i`).
- **2D Grid / Two Sequences:** `dp[i][j]` = optimal answer for cell `(i, j)` or prefixes `A[0..i-1]` and `B[0..j-1]`.
- **State Machine:** `dp[i][state]` = optimal value at step `i` while in discrete mode `state` (e.g., `HOLD`, `SOLD`, `COOLDOWN`).

---

## 2. State Transition Equation

Express `dp[current]` strictly in terms of **smaller, already-solved subproblems** by enumerating every valid choice at the current step:
- **Decision / Choice:** `dp[i] = max(skip_i, take_i + dp[prev_valid])`
- **Accumulation / Counting:** `dp[i] = sum(dp[prev_state])`

---

## 3. Base Cases

Define the **non-reducible boundary states** where recursion terminates or tabulation begins:
- Empty prefix / zero capacity: `dp[0] = 0` (or `1` when counting ways, such as `ways[0] = 1`).
- Out-of-bounds sentinels: `INT_MAX / 2` for minimization problems (avoiding integer overflow on `+ 1`), `INT_MIN / 2` for maximization problems.

---

## 4. Order of Computation

Choose an evaluation order that guarantees **every prerequisite state is populated before it is read**:
- **Top-Down (DFS + Memoization):** Natural recursive formulation; visits only reachable states and handles irregular jump transitions easily.
- **Bottom-Up (Iterative Tabulation):** Eliminates recursion stack overhead and enables cache-friendly sequential memory access (e.g., `i` from `1` to `N`, or reverse `w` from `W` down to `weight[i]` in 0/1 Knapsack).

---

## 5. Space Optimization

Inspect the recurrence dependencies to **drop unnecessary dimensions**:
- If `dp[i]` depends only on `dp[i - 1]` and `dp[i - 2]`, compress $O(N)$ memory to **$O(1)$ rolling scalar variables** (`prev2`, `prev1`).
- If `dp[i][j]` depends only on the previous row `dp[i - 1][...]`, compress $O(M \cdot N)$ memory to **$O(N)$ single-row tabulation**.

> **Core Checklist:** `State -> Transition -> Base Cases -> Evaluation Order -> Space Compression`. Never jump to space optimization until the unoptimized recurrence and base cases are verified on a small example.
