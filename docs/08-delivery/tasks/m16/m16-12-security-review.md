---
category: delivery
title: "M16-12 Security review"
status: todo
updated: 2026-12-23
related:
  - 08-delivery/m16-plan.md
  - 08-delivery/roadmap-tasks.md
id: M16-12
milestone: M16
feature: M16-REV
type: review
wave: 13
depends_on: [M16-11]
model: main
owns: [docs/05-policies/]
---

# M16-12 Security review

## Goal
Close M16 without an open finding above low. This opens the app to people outside for the first time, so it gets more time than usual.

## Before
M16-TS passed without exception. Read its report and repeat ten attacks of your own choice.

## Check, besides the standard review
1. Sign-in for AI tools against the current OAuth and MCP security advice: way back, PKCE, audience, copied tokens, false tools, a page that tricks someone into "Allow".
2. Guest keys and password links: random, hashed, shown once, not in logs, errors or metrics; `dlk_` known to gitleaks.
3. Contributor and guest: every address of the API tried; nothing of families, other people's drafts or metrics.
4. No way to publish, delete or change published things through MCP, also not by odd input, double calls or content that is accepted later.
5. Hidden instructions: a lesson and an idea that tell the reading AI to do something; what reaches whom?
6. Uploads: decoded and written new; memory limits; one-time address.
7. Request form: floods, taking someone else's email, finding out who has an account.
8. Metrics hold no content; deleting a person's account removes or unlinks their rows.
9. New packages: source, license, known problems.
10. Privacy notice: a part for contributors (name, email, usage). Terms and this part are added to the lawyer's list. **Requests stay off until that is answered.**
11. New row in the security log.
12. The [steps for opening](../../../05-policies/ai-access-security.md#opening-step-by-step) go to the user; only step 1 is open now.

## Report
