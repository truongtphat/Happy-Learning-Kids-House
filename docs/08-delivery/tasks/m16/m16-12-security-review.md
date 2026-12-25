---
category: delivery
title: "M16-12 Security review"
status: done
updated: 2026-12-26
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
2026-12-26. **Passed; nothing open above low.** One finding, fixed here. M16-11, the user's own try, was not waited for: it checks how helpful the tools are, not how safe.

**The ten attacks**, on a local copy with an empty database:

| # | Tried | Result |
|---|---|---|
| 1 | One sign-in request answered 20 times by two people; its answer opened ten times | one answer, one code |
| 2 | PKCE `plain`, missing, wrong or no verifier | refused |
| 3 | One refresh token used 30 times at once | one answer; then the whole connection is ended |
| 4 | Guest key changed in seven ways, and used after its end | refused |
| 5 | Password link: 20 at once, for an admin, made by a contributor | one works; the others are refused. Old sessions and connections end |
| 6 | Who has an account: time and answers for known and unknown emails, also after five wrong passwords | no difference |
| 7 | 40 requests for access from 40 addresses | all wait for the admin, who may have at most 100 waiting; nobody gets in |
| 8 | A lesson and an idea with orders for an AI | seen only by their maker's own tool and by the person reviewing, never by the admin's AI. A **published** lesson can be read by every tool, so the review matters |
| 9 | Marked text in every field of MCP and of the sign-in, then a search in all tables and the log | **Found:** the log, see below. The tables of the metrics have none |
| 10 | Area removed, person paused, main switch off while connected | the next call is refused |

**Found and fixed, low (F2):** the MCP package wrote every name a tool sends into the server log: tools, methods, guides and prompts. That can be any text, and with a line break a made-up line. The package may no longer write to the log; our own guard notes mistakes by their kind. Five of the six new test cases failed before the fix. After it, the full suite (1,210) and all attack tests in three random orders (237 each) passed again. The 30 minutes of random data, the 20 rounds and the switches of [M16-TS](m16-ts-attack-gate.md) were not repeated: the fix changes only what is logged.

**The list**

| # | Result |
|---|---|
| 1 | Attacks 1 to 3 and the 16 variants in M16-TS. The page before "Allow" cannot be put into a frame |
| 2 | Random, stored as hashes, shown once; not in the log. gitleaks knows `dlk_` |
| 3 | Every address × every kind of person is a test |
| 4 | No such tool; published files are compared before and after each tool |
| 5 | Attack 8 |
| 6 | Pictures are decoded and written new; size and points are limited before unpacking; an address works once |
| 7 | Attacks 6 and 7. What stays possible is [written down](../../../05-policies/ai-access-security.md#what-stays-possible) |
| 8 | Metrics hold no content. **Low, open:** an account that made something cannot be deleted yet; it must be possible before step 3 of opening |
| 9 | ModelContextProtocol and OpenIddict: Apache-2.0; SkiaSharp: MIT; qrcode.react: ISC. No known problem in our versions; 4 of 4 scanners clean |
| 10 | [Draft](../../../01-product/ai-access-spec.md#privacy-of-contributors) for the lawyer; the user adds it and the terms to the lawyer's list. Requests stay off until then |
| 11 | Added |
| 12 | [Steps for opening](../../../05-policies/ai-access-security.md#opening-step-by-step): only step 1 is open |

