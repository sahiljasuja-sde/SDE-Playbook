---
title: "SLA and Error Budgets in Deployment & Ops — From Basics to Practical Usage"
order: 715
subsection: "Area 07: Deployment and Operations"
tags: [ai-roadmap, deployment, area-07, concept-15]
---

# SLA and Error Budgets in Deployment & Ops — From Basics to Practical Usage

In reliability engineering and AI ops, an **SLI (Service Level Indicator)** is a concrete metric of service health (such as **availability / non-error rate**, **`p95` TTFT or end-to-end latency**, or **successful task/stream completion rate**); an **SLO (Service Level Objective)** is the **target reliability goal** for that SLI over a window (e.g., `99.5%` of requests succeed within `2.5s` `p95` over `30 days`); an **SLA (Service Level Agreement)** is the **external commitment/contract** (often with consequences if missed); and the **error budget** is the **allowed allowance of unreliability (`100% - SLO target`)** over that window—helping teams balance **shipping new AI features/models/prompts** against **protecting reliability** when budget runs low.

Instead of arguing abstractly over "is the system reliable enough?" or freezing releases forever, SLIs, SLOs, SLAs, and error budgets give teams a shared, measurable operational contract.

## 1. Real-world example: Using error budget to pace AI releases
Suppose your interactive AI assistant has a `30-day` SLO of **`99.5%` successful requests** (where a "good" request is non-error and within latency target):
* Over `100,000` requests in a window, a `0.5%` error budget allows **`500` bad/failed/slow requests** across that window.
* **Plenty of error budget remaining:** The team has room to ship iterative improvements safely using CI evals, canary rollouts, and monitoring.
* **Error budget nearly depleted or exhausted:** Reliability is under pressure—prioritize **stabilization, root-cause fixes, latency/error reduction, and safer/smaller changes** rather than piling on risky changes while the budget is burned.

## 2. How SLIs, SLOs, SLAs, and Error Budgets fit together
* **SLI:** What you actually measure (e.g., `successful_requests / total_requests`, `p95_ttft_ms`, `p95_latency_ms`).
* **SLO:** Your internal reliability target for that SLI over a time window (typically slightly tighter than any external SLA so you catch trouble before breaching customer commitments).
* **SLA:** External promise/agreement with users or customers.
* **Error Budget:** The permitted margin of failure (`1 - SLO`)—a practical tool for **risk management and release discipline**.

## 3. Practical rules for SLIs, SLOs & error budgets in AI systems
1. **Pick SLIs that reflect real user experience (including streaming/latency):** A request that returns HTTP `200` but times out or fails mid-stream hurts users—include real errors, timeouts, and key latency (`TTFT` / total time) in how you define good vs. bad events.
2. **Keep SLOs realistic and tied to real traffic & dependencies:** Set targets based on actual system behavior, upstream/model characteristics, and user expectations rather than arbitrary numbers that trigger constant false alarms or are ignored.
3. **Use error budget status to guide release & reliability priorities:** When error budget burns fast, focus on stability, fallbacks, rate/budget controls, and incident follow-ups before pushing high-risk changes.

## 4. Practical example: Fast burn rate on an error budget
Suppose a `30-day` error budget is budgeted to last `30 days`, and `60%` of the entire month's error budget is consumed in `36 hours`:
* Even if total errors aren't huge yet in raw count, **burn rate** shows the budget is depleting way too fast—signaling an active issue that needs attention now.

## 5. SLA and Error Budgets in Latency/Throughput, Observability & Incident Response
* **Pairs with `Time to First Token` (`05-07`), `Throughput vs. Latency` (`05-08`), `Observability and Tracing` (`04-06`), and `Incident Response` (`07-10`):** Gives concrete targets to your dashboards, alerts, canary gates, and incident response.

## 6. Practical: Error budget & burn-rate calculator in Python
```python
from dataclasses import dataclass

@dataclass
class ErrorBudgetStatus:
    slo_target: float
    window_days: int
    total_events: int
    bad_events: int
    elapsed_days: float

    def evaluate(self) -> dict:
        allowed_error_rate = max(0.0, 1.0 - self.slo_target)
        budget_total_bad = self.total_events * allowed_error_rate
        remaining_bad = budget_total_bad - self.bad_events
        budget_consumed_pct = (self.bad_events / budget_total_bad * 100.0) if budget_total_bad > 0 else 0.0
        elapsed_pct = (self.elapsed_days / self.window_days * 100.0) if self.window_days > 0 else 0.0
        burn_rate = (budget_consumed_pct / elapsed_pct) if elapsed_pct > 0 else 0.0

        return {
            "slo_target": f"{self.slo_target:.2%}",
            "observed_error_rate": f"{(self.bad_events / max(1, self.total_events)):.2%}",
            "budget_consumed_pct": round(budget_consumed_pct, 1),
            "remaining_bad_events_est": round(remaining_bad, 1),
            "burn_rate_vs_elapsed": round(burn_rate, 2),
            "release_stance": "freeze_risky_changes_and_stabilize" if burn_rate > 1.5 or remaining_bad < 0 else "normal_guarded_rollouts",
        }

status = ErrorBudgetStatus(
    slo_target=0.995,
    window_days=30,
    total_events=50_000,
    bad_events=180,
    elapsed_days=5.0,
)
print("Error budget status:", status.evaluate())
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| SLI, SLO, and SLA all mean the exact same thing | **SLI** is the measured metric, **SLO** is the internal reliability target, **SLA** is the external agreement/commitment, and **error budget** is the allowed failure allowance (`1 - SLO`) |
| `100.000%` availability/reliability is always a practical goal | Aiming for `100%` ignores real-world dependencies, latency/cost trade-offs, and velocity—use explicit SLOs and error budgets instead |
| Error budget is a license to ignore quality or push broken code | Error budget manages risk and release pacing—you still test, canary, monitor, and fix root causes |
| Only HTTP `500` counts as a bad event for an AI service | Timeouts, upstream failures, broken streams, or severe latency SLO breaches can also degrade user experience—define SLIs thoughtfully |

## 8. SDE2 / AI engineering interview questions
* **Q1. How do SLIs, SLOs, SLAs, and error budgets relate to each other in production AI systems?** An **SLI** is a concrete metric of service health (such as successful request rate or `p95` TTFT/latency); an **SLO** is the target objective for that SLI over a rolling window (e.g., `99.5%` over `30 days`); an **SLA** is an external commitment tied to that reliability; and the **error budget** is `100% - SLO`—the tolerable amount of unreliability used to guide release velocity vs. reliability work.
* **Q2. What SLIs are meaningful for an LLM, RAG, or agent service?** Availability/success rate (excluding invalid client requests where appropriate, or tracking error/timeout/429 rates), latency percentiles (`p50`/`p95` TTFT and end-to-end latency), stream completion rate, and—paired with evals—grounding/task quality metrics.
* **Q3. How should error budget burn rate influence engineering decisions?** When error budget consumption is healthy and within pace, teams can ship changes iteratively behind evals and canaries; when burn rate spikes or the budget is nearly exhausted, teams prioritize incident mitigation, stability/latency/fallback fixes, and holding back risky changes until reliability recovers.
* **Q4. Why do teams often set internal SLOs slightly stricter than external SLAs?** Having internal SLOs and alerts trigger *before* an external SLA is breached gives the team early warning and room to mitigate incidents before external commitments are missed.

## 9. Test your understanding
1. What is the difference between an **SLI**, an **SLO**, and an **SLA**? *(SLI is the measured indicator/metric; SLO is the internal target for that metric over a window; SLA is an external agreement/commitment.)*
2. How is an **error budget** defined relative to an SLO? *(As the allowed allowance of unreliability—`100% - SLO target` over the window.)*
3. What should happen when error budget burns much faster than expected? *(Prioritize stability, root-cause fixes, fallbacks/limits, and holding back risky changes rather than pushing high-risk rollouts blindly.)*
4. Why can HTTP `200` alone miss real AI user pain? *(Because slow TTFT/latency, timeouts, or mid-stream failures can still hurt user experience.)*

**Key mental model:** Use SLIs to measure real health, SLOs to set targets, error budgets to pace risk and releases, and SLAs to frame external commitments.
You have now completed all 15 guides for Area 07 (Deployment & Ops — 07-01 through 07-15)!
