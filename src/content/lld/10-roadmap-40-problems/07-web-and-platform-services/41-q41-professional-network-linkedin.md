---
title: "Q41: Professional Network (LinkedIn)"
order: 2141
difficulty: Hard
tags: [lld, cpp, professional-network, social-graph, job-platform, feed]
subsection: "LLD - Web and Platform Services"
---

# Q41: Professional Network (LinkedIn)

Design a professional network that models profiles and connections, publishes content, generates a feed, and supports job postings and applications. Keep privacy and feed-ranking policy explicit rather than embedding them in entity classes.

## Requirements

1. Maintain profiles with headline, skills, education, and work experience.
2. Send, accept, reject, or withdraw connection requests; allow following users or companies.
3. Create posts and support reactions, comments, and sharing.
4. Publish jobs, search by role/location/skills, and track application state.
5. Support profile and post visibility rules, notifications, and direct messages.

For a focused interview, select one or two flows—such as connection requests and feed generation—and state which features are out of scope.

## Core model

| Type | Responsibility |
| --- | --- |
| `UserProfile` | Owns profile fields and references to connections/followed entities |
| `ConnectionRequest` | Tracks requester, recipient, and pending/accepted/rejected state |
| `Post`, `Comment`, `Reaction` | Represent authored content and interactions |
| `JobPosting` | Holds role, location, skills, owner, and publication state |
| `JobApplication` | Tracks one candidate's progress for one job |
| `FeedService` | Selects visible posts and applies a ranking policy |
| `VisibilityPolicy` | Authorizes profile, post, and message reads |
| `NotificationService` | Delivers connection, post, and job events |

Model application transitions explicitly, for example:

```text
APPLIED -> IN_REVIEW -> INTERVIEW -> OFFER
                          \-> REJECTED
```

Enforce one active application per `(userId, jobId)` pair unless the product requirements specify otherwise.

## Feed-generation trade-offs

- **Fan-out on write:** Push post IDs into followers' timelines when a post is created. Reads are fast, but a highly followed account creates expensive writes.
- **Fan-out on read:** Fetch and rank recent posts from followed entities at read time. Writes are cheap, but reads do more work.
- **Hybrid:** Push ordinary accounts and pull unusually high-follower accounts; define the merge and ranking contract.

Paginate with a stable cursor rather than an offset when new posts may arrive between requests.

## Important invariants and follow-ups

- Apply visibility checks before returning profiles, posts, or messages.
- Make connection transitions idempotent and reject invalid transitions.
- Prevent duplicate active applications for the same user and job.
- Decide how blocks, withdrawn requests, removed connections, and deleted accounts affect existing feed entries.
- Keep ranking injectable so recency, relevance, and affinity can change independently.
- Treat notifications as side effects; do not hold profile or graph locks while calling external delivery code.

