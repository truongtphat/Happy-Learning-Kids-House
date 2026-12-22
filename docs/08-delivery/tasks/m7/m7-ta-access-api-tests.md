---
category: delivery
title: "M7-TA Gate: child access API"
status: done
updated: 2026-12-22
related:
  - 01-product/child-access-spec.md
  - 08-delivery/roadmap-tasks.md
id: M7-TA
milestone: M7
feature: M7-FC
type: test
wave: 5
depends_on: [M7-07, M7-08, M7-09]
model: main
owns: []
---

# M7-TA Gate: child access API

## Commands
`dotnet test api/DreamyLearn.slnx` (Docker running)

## Results
| Check | Result |
|---|---|
| Unit tests | 255 passed |
| Database tests (Docker) | 108 passed |
| `dotnet format`, api-client | clean, 4 passed |

The suite now makes more than 300 requests a minute, so `RateLimiting:GlobalPermitPerMinute` is configurable; only the tests raise it.
