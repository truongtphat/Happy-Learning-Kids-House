---
category: product
title: "AI access: design DreamyLearn with Claude, Codex and other AI tools (MCP)"
status: decided
updated: 2026-12-26
related:
  - 08-delivery/m16-plan.md
  - 03-content/content-workflow.md
  - 05-policies/security.md
  - 05-policies/child-safety-and-privacy.md
  - 01-product/scene-maker-spec.md
---

# AI access: design DreamyLearn with Claude, Codex and other AI tools (MCP)

**Nothing is built. Planned as [M16](../08-delivery/m16-plan.md), after the scene maker.**

## Goal
The user, and people they approve, design content with the AI tool they already use. MCP (Model Context Protocol) is the common way for such tools to call an app. DreamyLearn needs no AI provider, key or budget of its own for this.

## Decided by the user (2026-12-23)
| Topic | Decision |
|---|---|
| Publishing | AI only makes drafts. Only the user publishes, for everything |
| Who | The user, and others whose request the user approved |
| Sign-in | Others have an account, and the AI tool signs in with that same account. People who do not want an account get another kind of access |
| Scope | Every feature of the app can be designed with AI |
| Metrics | Use of the MCP tools is measured |
| Later | AI is built into the system itself ([below](#later-ai-inside-the-studio)) |

## What can be designed
| Area | AI can read | AI can make | Result |
|---|---|---|---|
| Lessons | Published lessons, own drafts, review notes | New lessons, new versions, translations | Draft, then "In review" |
| Curriculum | Goals, and which have no lesson | – | Knows what to make next |
| Levels | Islands and levels | A new level, or a new order | Proposal |
| Coloring pictures, crayons | All published ones | Pictures, crayon boxes and sizes | Proposal |
| Scenes | Published scenes and the lists of choices | New scenes, or a changed copy | Proposal |
| Pictures | The library | Uploads | Private until used in something accepted |
| Sound | Which lessons lack recordings | – | A list to work from |
| **Anything else:** a new island, activity type, sticker, feature | The guides | An **idea**: title, description, reasons, open questions | Proposal to read |

**Honest limit:** a new island, activity type or feature needs code. For those the AI writes an idea; building it stays the work of a coding agent in the repo, with its reviews.

## Drafts and proposals
- **Lessons** already have versions and a review, so AI uses those.
- **Everything else** becomes a **proposal**: a separate copy in one inbox. It never touches the draft you are working on. "Accept" puts it into the Studio, still unpublished; then you change and publish it as usual. "Decline" takes a note the AI can read.
- Every lesson version and proposal shows who made it and with which AI tool.
- Content made through MCP can be published **only by an admin**, even if another reviewer exists.

## Access for others
| Who | How they sign in |
|---|---|
| You and other staff | The Studio account they already have |
| **Contributors** (the normal way) | An own account, made when they ask for access. **The AI tool uses the same account** |
| **Guests** who do not want an account | An access key that you make and give them |

### With an account
1. The person opens "Request access" on the Studio's sign-in page: name, email, password, why, and which areas. They accept the [contributor terms](#contributor-terms).
2. The account exists at once but can do nothing. Signing in shows "waiting", or your answer. The person also gets a **check word** and tells it to you outside the app.
3. You approve with the check word and chosen areas, or decline with a note.
4. They add DreamyLearn's address to their AI tool. The browser opens, they sign in with their account, see what the tool may do, and press "Allow". There is no key to copy or lose.

- **The email is not checked**, because we have no email service. The check word shows that the person you talk to is the one who made the account. Approve only people you know.
- For a forgotten password you make a link that works once, for 24 hours.
- Each connected tool is listed and can be disconnected by the person or by you.
- A contributor sees published content and only their own drafts, proposals and uploads. No other people's drafts, no families, no metrics of others.
- You can pause or end a person's access; it works at the next call. Their work stays.
- Requests without an answer are deleted after 30 days, declined ones after 90, with the account.

### Without an account
1. They ask you directly. In the Studio you make a guest access: name, areas, end date (7, 30 or 90 days), and you confirm that they accepted the terms.
2. You get a key, shown once, and give it to them in a safe way.
3. They put it into their AI tool. Works with tools that can send a key: Claude Code and Codex.

- Guests can do the same as contributors, through the AI tool only; they never enter the Studio. Your answers reach them through the tool ("list my work").
- A key is weaker than an account: whoever has it can use it. So it always ends, has its own lower limit, and only you can make one.

### Parent accounts are separate
A parent who wants to design content makes a contributor account, also with the same email. A parent account opens children's data, and an AI tool must never be connected to that.

### Contributor terms
Own work or freely usable, no copied characters or brands; no personal data or photos of children; DreamyLearn may use, change and publish it; use is recorded as listed under [metrics](#metrics). The exact text needs the lawyer before anyone but the user gets access.

### Privacy of contributors
Draft for the lawyer; it is shown together with the terms. **Requests stay off until it is confirmed.**

- **We store:** name, email, password (only as a hash), the reason and areas of the request, which terms were accepted, the decision and its note, the work itself, and what stands under [metrics](#metrics).
- **For what:** to decide on the request, to know who made what, and to keep the app safe. Nothing is sold or used for advertising.
- **Who sees it:** the admin. Families see neither names nor numbers. The person's AI tool is their own; its maker's rules apply to what is typed there.
- **How long:** a waiting request 30 days, a declined one 90 days, the security log 180 days, single calls 90 days, daily totals 400 days. The account stays until its owner asks for its end; published work stays without the name.
- **Rights:** see, correct, delete, take back the consent, by asking the admin. Deleting an account that made something is not built yet and comes before the first other person.

## Connections and keys
- A connection made by signing in works for MCP only, never for the Studio or the rest of the API. It ends after 90 days without use.
- Only AI tools on our list can ask for a connection. At the start: Claude Code, Codex and Claude's website and apps. Others are added when someone needs them.
- Guest keys are stored only as a hash and work only at their own address.

## Metrics
| Recorded for each tool call | Not recorded |
|---|---|
| Time, person or guest, name of the AI tool, which MCP tool, duration, result or error code, sizes, id of the lesson or proposal | What was written or asked, file contents, keys, the internet address |

**Shown in the Studio**
- Calls per day, by person, AI tool and MCP tool; errors and slow tools.
- The useful question: **how much of the AI's work is accepted?** Drafts and proposals made, sent, accepted, declined, and how many rounds each needed.
- Most frequent check errors: they show which guide is unclear.

Single calls are kept 90 days, daily totals 400 days. A contributor sees their own numbers. Nothing here is about children. The AI's own tokens and costs are not visible to us; they are in the person's account.

## Limits
60 calls a minute and 1,000 a day per person · 20 open lesson drafts and 30 open proposals · 50 MB of uploads not yet used · lesson content ≤ 256 KB. The user has ten times as much, a guest 300 calls a day, and everyone except you together 5,000 a day. One switch turns all AI access off.

## Safety
The full plan with every attack and its test: [AI access security](../05-policies/ai-access-security.md).

| Threat | Protection |
|---|---|
| AI publishes or deletes | Such tools do not exist; the server refuses it too |
| AI reaches families or children | The MCP part uses its own services without access to those tables; tested |
| A false AI tool asks for access | Only tools on our list; the page names the tool and what it may do; the answer goes only to that tool's known address |
| A leaked guest key | Hash only, end date, areas, last use shown, one press ends it; keys start with `dlk_` so secret scanners find them |
| Unsuitable or wrong content | Same checks as in the Studio, a check for links and markup, and your review |
| Hidden instructions in content the AI reads | Contributors' drafts are never shown to other people's AI. Text from content is marked as data in every answer |
| A flood of drafts or requests | Limits above; at most 100 open requests; limited tries per address |
| Copied art or text | Terms, source and tool stored with each upload, your review |

## Later: AI inside the Studio
Planned as M17. A "Design with AI" panel in the lesson, scene and Art corner editors, for people without their own AI tool.

- It calls **the same tools** as MCP, so rules, drafts, limits and metrics stay the same. That is why MCP comes first.
- It needs a provider, a key on the server and a monthly limit in money ([open question 7](open-questions.md)).
- AI for parents stays phase C of the [lesson maker proposal](custom-learning-paths-spec.md). Children never talk to an AI.

## Not included
Publishing or deleting by AI, access to children's or parents' data, changing app texts or code, public access without approval, payment for contributors.
