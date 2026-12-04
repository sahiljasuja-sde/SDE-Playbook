---
title: "Q43: Online Auction System"
order: 2143
difficulty: Hard
tags: [lld, cpp, online-auction, bidding, state-machine, concurrency]
subsection: "LLD - Booking and Commerce"
---

# Q43: Online Auction System

Design an auction service in which sellers create time-bounded auctions and buyers submit bids. Bid acceptance and auction closure must be serialized so two competing requests cannot both become the winning bid.

## Requirements

1. Create an auction with an item, seller, starting price, minimum increment, and start/end times.
2. Accept bids only while the auction is active and only when they meet the minimum bid.
3. Track the leading bid and notify a bidder when they are outbid.
4. Close the auction and determine the winner according to the end-time and tie-breaking rules.
5. Define cancellation, withdrawal, and payment/settlement scope explicitly.

## Core model

| Type | Responsibility |
| --- | --- |
| `Auction` | Owns auction state, current bid, history, and per-auction synchronization |
| `Bid` | Stores bidder, amount, and accepted timestamp/sequence |
| `AuctionService` | Creates auctions, routes bid requests, and closes due auctions |
| `BidPolicy` | Defines minimum increments, tie-breaking, or proxy-bidding rules |
| `AuctionObserver` | Delivers outbid and winner notifications outside the auction lock |

Example lifecycle:

```text
DRAFT -> SCHEDULED -> ACTIVE -> CLOSED
  \                         \
   -> CANCELLED               -> CANCELLED (only if policy allows)
```

## Atomic bid acceptance

Under the auction's lock:

1. Verify the auction is active and the request timestamp is within the allowed interval.
2. Reject a seller bidding on their own auction if the policy forbids it.
3. Compute the required minimum from the current highest bid or starting price.
4. Validate the amount and record the new bid atomically.
5. Capture the previous leader, release the lock, then send notifications.

Use a per-auction lock so unrelated auctions can proceed concurrently. Do not invoke notification callbacks while holding it. A retry should carry an idempotency key or unique bid request ID so a network retry cannot create duplicate bids.

## Follow-ups and trade-offs

- Define whether the end timestamp is inclusive and how bids racing with closure are ordered.
- Decide whether equal bids are rejected or resolved by accepted sequence/time.
- Proxy bidding can automatically raise a user's bid up to a declared maximum; make its ordering and privacy rules explicit.
- A soft-close policy may extend the end time when a valid bid arrives near closing.
- Explain how payment failure, winner cancellation, and auction relisting affect state.

