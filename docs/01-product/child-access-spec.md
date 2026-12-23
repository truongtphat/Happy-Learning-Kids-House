---
category: product
title: "Child access spec: an adult opens the app for each child"
status: decided
updated: 2026-12-23
related:
  - 01-product/vision-and-decisions.md
  - 04-architecture/data-model.md
  - 05-policies/child-safety-and-privacy.md
  - 08-delivery/roadmap-tasks.md
---

# Child access spec

**Every child plays because a responsible adult opened the app for them, for a time the adult chose.** The child never has an email, a password or an account. Agreed with the user on 2026-12-22 ([decision log](../06-decisions/decision-log.md)).

## Words we use
| Word | Meaning |
|---|---|
| Adult | Parent or guardian now; teacher later |
| Device link | Connects one device to one child, made by the adult. No adult is signed in on that device |
| Access pass | The time during which one child may play. It has an end date and is renewed only by an adult |
| Grown-up PIN | A 6-digit code the adult sets, to renew a pass on the child's device without internet |
| Demo lesson | A lesson anyone can try without an account. Nothing is saved |

## Before the pilot
### Opening the app
- **No account:** only two demo lessons (`lang-letters-01` and `math-count-01`). No progress, stars, stickers or usage totals are recorded.
- **Adult's own device:** the adult signs in and picks the child, as today.
- **Child's own device:** in the parent area the adult taps "Open for Mai" and gets a QR code and a typed code. The child's device opens the link, and from then on shows only that child.
- The parent area lists each child's linked devices and can disconnect them.
- "Play without a profile" goes away.

### Access pass
- Lengths: today, 1 week, **1 month (default)**, or a chosen date up to 1 year ahead. A pass ends at the end of the chosen day, in the adult's time zone.
- One pass per child covers all their home devices.
- The parent area shows the end date and a notice from 3 days before. The child never sees a countdown or a warning.
- The pass is checked when the map, an island or a lesson opens, never during a lesson: a started lesson can always be finished.
- When it has ended, the child sees a kind screen: "Nunu is waiting for your grown-up." Progress, stars and stickers are kept. The demo lessons are not offered there, or they would be a way around the lock.
- **Renewing** needs the account password or the grown-up PIN, never only the multiplication question: a child who can multiply must not be able to renew. The adult picks a new end date each time.
- The adult can also renew or end a pass from their own device; the child's device picks it up when it is online.

### With the daily time limit
The daily limit answers "how long today" and opens again tomorrow. The pass answers "until what date" and waits for an adult. Both can be on; whichever ends first applies. The daily limit reaches every device of the child at its next sync. Play time on all of the child's devices is added up. A device without internet uses its own time plus the last total it knew.

### Offline rules
- Linking a device needs internet once. After that, play never waits for the network ([rule](../../AGENTS.md)).
- The end date is stored on the device, so locking works offline. Renewing offline uses the grown-up PIN and adds at most 7 days; the adult sees it in the parent area after the next sync.
- An expired adult sign-in pauses sync. It never locks the child.
- Ending a pass or disconnecting a device early takes effect when that device is next online.
- The app remembers the latest time it has seen, so turning the clock back does not extend a pass. This is meant for children, not as strong protection.
- Logging out on a linked device keeps its child, who goes on playing. Only disconnecting the device, or deleting the child or the account, removes that child's data.
- When a device learns that its link or child is gone, it removes that child's data. This also covers an account deleted on another device.

### Security rules
- A link code is random, works once, expires after 10 minutes, is stored only as a hash and is rate limited. In the QR link it sits after `#`, so it never reaches server logs.
- A linked device gets its own credential in an `HttpOnly` cookie, stored hashed, that can do only two things: read its own child's name, avatar, pass and learning path, and sync that child's progress and play time. It cannot open the parent area, export, delete or see siblings.
- The grown-up PIN is stored only as a slow hash. After 5 wrong tries the app waits 5 minutes. Someone with technical skill and the device could still break a 6-digit PIN, so it can only renew a pass, nothing else. The device checks the PIN, not the server: the adult's protection is that every such renewal lasts at most 7 days and is shown to them.
- Passes, links and their times are part of the account download and are deleted with the child.

## After the pilot
| Role | Can do |
|---|---|
| Parent or guardian | Create the child, consent, see progress, download, delete, approve a class |
| Second guardian (invited) | See progress, open the app and renew passes |
| Teacher | Open the app for their class on class devices and see time and learning progress in that class only, never time at home. Cannot see the parents' details or delete a child |

- **Parents create the child and join a class with a code.** A teacher probably cannot consent for a parent (question for the lawyer).
- Class devices show the class list; each child enters their picture PIN.
- A class pass and a home pass are separate. A teacher controls only the class pass; a parent can also end their child's class access.
- These adults use the grown-ups area, never the admin CMS: the CMS is for staff who write and publish lessons, and mixing them would put children's data and publishing rights behind one permission check.

## Waiting for the lawyer
- Can a teacher consent for a parent, and what may a teacher see?
- How long may we keep the data of a child whose pass ended and was never renewed?
- Must a child aged 7 or over agree too, and must age be checked? Either would add a step where the adult opens the app.

## Out of scope
Emails or push messages (there is no email provider), school administration, payments, and any screen where a child signs in.
