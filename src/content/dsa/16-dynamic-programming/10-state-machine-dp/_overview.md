---
title: "State Machine DP"
order: 1083
subsection: "Dynamic Programming - State Machine DP"
---

# State Machine DP

Model each allowed status or action as a state and transition between states as decisions occur over time.

## Recognize the pattern

Name states precisely (for example holding, not holding, or cooldown), prohibit invalid same-step transitions, and initialize impossible states to a safe negative or positive infinity.

## Included problems

- **83.** [Best Time to Buy and Sell Stock](best-time-to-buy-and-sell-stock)
- **84.** [Best Time to Buy and Sell Stock II](best-time-to-buy-and-sell-stock-ii)
- **85.** [Best Time to Buy and Sell Stock III](best-time-to-buy-and-sell-stock-iii)
- **86.** [Best Time to Buy and Sell Stock IV](best-time-to-buy-and-sell-stock-iv)
- **87.** [Best Time to Buy and Sell Stock with Cooldown](best-time-to-buy-and-sell-stock-with-cooldown)
- **88.** [Best Time to Buy and Sell Stock with Transaction Fee](best-time-to-buy-and-sell-stock-with-transaction-fee)
- **89.** [Student Attendance Record II](student-attendance-record-ii)
- **90.** [Minimum Swaps to Make Sequences Increasing](minimum-swaps-to-make-sequences-increasing)

For each problem, identify the state and transition first, then validate the recurrence against small and boundary inputs before optimizing.
