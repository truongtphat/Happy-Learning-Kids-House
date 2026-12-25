---
category: policies
title: "AI access: security and anti-cheating plan"
status: decided
updated: 2026-12-26
related:
  - 05-policies/security.md
  - 01-product/ai-access-spec.md
  - 08-delivery/m16-plan.md
  - 07-engineering/testing-and-refactoring.md
---

# AI access: security and anti-cheating plan

**Approved with [M16](../08-delivery/m16-plan.md) on 2026-12-23.** "Cheating" here means getting in without permission, getting more rights, going around the review, going around limits, or faking the numbers.

## What must never happen
1. A child sees something you did not look at and publish.
2. Someone outside reaches data about a family.
3. Someone uses AI access without your permission, or keeps it after you took it away.

## Principles
- **The server decides.** What an AI tool, the browser or a person says about itself is never trusted.
- **Deny by default.** What is not decided is refused; if a check cannot run, the answer is no.
- **Two walls for the worst cases.** Families: our code and the database rights. Publishing: no tool, and the server's own rule.
- **One place for each rule**, used by the Studio and MCP alike.
- **Ends quickly.** Pausing, disconnecting and the main switch work at the next call.

## Found while checking today's code
Found by reading the code on 2026-12-23. **Fixed on 2026-12-24 with [M16-15](../08-delivery/tasks/m16/m16-15-close-gaps.md)**, each after a test that failed before, except lesson content, which M16-02 checks on the server.

| Found | Effect | Weight |
|---|---|---|
| A refresh token can be used twice at the same moment (parents and staff): it is read, then marked as used, in two steps | A copied token can stay unnoticed | Medium |
| Saving a draft and publishing it at the same moment do not notice each other | The stored version can differ from what was reviewed | Medium; matters once others write drafts |
| A changed staff role works only after up to 15 minutes, because the role is read from the token | Short extra rights | Low today, medium with others |
| Sign-in is limited per address, not per account | Slow guessing from many addresses | Medium before going online |
| Lesson content is fully checked only in the Studio | A direct call can save anything; publishing builds from it | Low today, high with others |
| `StaffOnly` accepts every staff role | A new role would get rights by accident | High with M16 |

Good and kept: device codes already solve the same-moment problem, tokens are stored as hashes, everything is closed to anonymous callers by default, and staff and parent accounts are separated and tested.

## Attack list
50 ways to cheat. Each has a number, a rule and at least one test with that number.

### A. Getting in without permission
| No. | Someone tries to … | What stops it | Card |
|---|---|---|---|
| A1 | Use a waiting, declined or paused account | `AiAccessCheck` refuses at every call, not only at sign-in | M16-01 |
| A2 | Send extra fields with the request: role, areas, "approved" | Unknown fields are refused; role and state are set only by the server | M16-01 |
| A3 | Guess passwords, also from many addresses | Limit per account **and** per address; slower after each miss, never locked for good, so nobody can lock you out | M16-15 |
| A4 | Find out who has an account | Same answer and about the same time for known and unknown emails | M16-01 |
| A5 | Ask for access with someone else's name or email | **Check word:** the person sees it after asking and tells it to you outside the app. You must type it to approve; five tries | M16-01 |
| A6 | Guess or reuse a guest key, use it at the other address or after its end | 32 random bytes, hash only, checked at every call | M16-01 |
| A7 | Use a password link twice, late, or for an admin | One use, 24 hours, contributors only; ends all sessions and connections | M16-01 |
| A8 | Take over your account with a stolen password | Second step at admin sign-in; password again for sensitive actions | M16-16 |

### B. Tricking the sign-in of AI tools
| No. | Someone tries to … | What stops it | Card |
|---|---|---|---|
| B1 | Pretend to be another tool, or an unknown one | Fixed list; unknown tools get a page and no redirect | M16-14 |
| B2 | Change the way back so that the code goes to the attacker | Exact match; only the port of a local address may differ | M16-14 |
| B3 | A bad program on the person's computer pretends to be Claude Code | Cannot be fully prevented by anyone. The page shows the local address, warns, and asks "did you start this?"; new connections are listed | M16-14 |
| B4 | Steal a code, or use it twice | PKCE S256, 1 minute, one use; a second use ends the connection | M16-14 |
| B5 | Copy a refresh token, or use it twice at the same moment | Taken in one database step; a copy ends the connection | M16-14 |
| B6 | Use a Studio token for MCP or the reverse; a token for another server | Audience and kind are checked on both sides | M16-14 |
| B7 | Forge or change a token: other key, "no signature", other person | Fixed method and key; tokens are looked up in the database | M16-14 |
| B8 | Make someone press "Allow" without knowing: hidden frame, prepared link, foreign page | No frames, the choice needs the Studio's session token, the request ends after 10 minutes and one answer | M16-14 |
| B9 | Ask for more areas than allowed | Only areas the person has; checked again at each call | M16-14 |
| B10 | Send a false host name so that sign-in information points elsewhere | Our address comes from the settings, never from the request | M16-14 |
| B11 | Find a token in logs or the browser history, because a tool put it into the address | A token counts only in the header. In the address or a form it is refused | M16-TS |

### C. Getting more rights
| No. | Someone tries to … | What stops it | Card |
|---|---|---|---|
| C1 | Call any other part of the API as contributor or guest | Deny by default. A test reads **all** addresses from the running app and fails for each one without a decided rule | M16-01 |
| C2 | Use the id of someone else's draft, proposal, upload, connection or numbers | Every search is limited to the owner; answer as for an unknown id | M16-03 |
| C3 | Use an admin's connection to publish | MCP gives nobody admin power | M16-04 |
| C4 | Keep rights after they were taken: old token, call already running | Rights are read from the database at each call and again right before saving. Whoever takes access away waits for the calls that are saving (`AiAccessLock`), so nothing is saved after "off" | M16-15 |
| C5 | Call a tool that is not in the list shown | Area is checked in the call, not only in the list | M16-04 |
| C6 | Send fields that only the server may set: author, state, "made with" | Unknown fields are refused | M16-04 |

### D. Getting content past your review
| No. | Someone tries to … | What stops it | Card |
|---|---|---|---|
| D1 | Publish, or change something published, by any tool or order of calls | No such tool; published files are compared before and after every tool | M16-04 |
| D2 | **Change it after you looked:** save at the same moment as you publish | Publishing and accepting name the exact content you saw (hash). Something else → "changed, look again" | M16-02 |
| D3 | Remove the mark "made with AI" by copying or a new version | The mark is inherited. Work by a contributor or guest always needs an admin, with or without mark | M16-02 |
| D4 | Replace a picture after acceptance | Files never change; a new picture is a new id | M16-06 |
| D5 | Hide text: invisible or right-to-left characters, similar letters, only in Vietnamese, in picture descriptions, in feedback | Such characters are refused; the review lists **every** text in both languages, also those not seen on screen. Ids and goal codes, which the review does not show, follow the same rules and have at most 64 characters; only a random id (UUID) may look like a phone number, because one in four does | M16-02 |
| D6 | Hide a link, phone number or address: "w w w", words, line breaks | Text is cleaned first, then checked; unclear, such as digits as words → marked for you. In titles and names, where no mark is shown, unclear is refused too. A number split over several answers is not found | M16-02 |
| D7 | Send different data to the check and to the app: double or unknown fields, odd numbers | Strict reading; we save what was checked, not what was sent | M16-02 |
| D8 | Go around the check by sending to review directly | The check runs in the service that every way uses | M16-02 |
| D9 | Take the name of an existing or archived lesson, and so its children's progress | Names are unique for ever, also after archiving | M16-02 |
| D10 | A wrong answer marked as correct | Counts and sums are calculated; the review shows the correct answer of each question; the rest is your judgment | M16-02 |
| D11 | Text that gives orders to your own AI during review | Other people's work is never given to your AI by our tools; texts are marked as data | M16-04 |
| D12 | Make you accept a long list without looking | No "accept all"; each opens on its own | M16-08 |
| D13 | Hide orders for an AI in a name, reason, note or idea: the invisible copy of the alphabet, letters that show nothing, piles of marks | Whole characters are checked, not halves of them, and all that shows nothing is refused | M16-TS |
| D14 | Write a link so that a person can read it and the check cannot: `example(.)com`, other signs that look like a dot, numbers as an address, emoji digits | They are read as a dot or digit first; words joined by a dot, `//name` and number addresses are marked for you | M16-TS |

### E. Going around limits and faking numbers
| No. | Someone tries to … | What stops it | Card |
|---|---|---|---|
| E1 | Many calls at the same moment | Counted in one database step before the work. Counting fails → refused | M16-04 |
| E2 | More accounts, keys, tools or connections | Counted per person; new people need you; also a limit for everyone except you together: 5,000 calls a day | M16-04 |
| E3 | Failing calls to stay below the limit | Every call counts, also refused ones, and reading a guide as a file or using a prompt | M16-04 |
| E4 | Pretend to be another AI tool in the numbers | The name comes from the connection. For guests it is shown as "said by the tool" | M16-04 |
| E5 | Look better: withdraw bad work, split work into many small parts | Withdrawn work has its own number; the number of decisions is always shown; only your decisions count | M16-09 |
| E6 | Break the page or a file with a name such as code or a formula | Names are plain text, limited, and escaped everywhere | M16-09 |
| E7 | Block the server: deep or huge data, a small picture that unpacks to a giant one | Limits for size, depth, picture points and time, before unpacking | M16-06 |
| E8 | Fill the disk or the inbox | Limits per person, and unused uploads are deleted | M16-06 |

### F. Reaching families and children
| No. | Someone tries to … | What stops it | Card |
|---|---|---|---|
| F1 | Read or change data of families by any tool, id or odd input | MCP uses **its own database login without rights to those tables**. A mistake in our code then gives an error, not data | M16-04 |
| F2 | Learn something from error messages, times or logs | Errors have only our codes; keys, emails and texts are never logged, nor the names a tool sends. The MCP package may not write to the log, only our own guard | M16-04 |
| F3 | Connect an AI tool to a parent account | The sign-in accepts Studio accounts only | M16-14 |

## What stays possible
- **Finding out whether an email has an account, with effort.** The answer to a request never tells. But someone who asks with another person's email and then signs in with the new password learns it from whether that works. Only checking emails would prevent this, and we have no email service. Each try costs one of 3 requests an hour and shows up in the security log.
- A person you approved gives their access to someone else. We see unusual use, not the person.
- A bad program on an approved person's computer uses their connection. It can only make drafts.
- Content that is wrong but looks right. Your review is the last check; there is no automatic replacement.
- **Stars and answers of children** are worked out on the device, because the app works offline. That is a different matter, already [accepted](../01-product/custom-learning-paths-spec.md#safety): there is nothing to win. Nobody should use them as test results.

## Watching
- **Security log** in the Studio (admin only): requests, approvals, new and ended connections and keys, changes of rights, refused calls, admin sign-ins. No texts, keys or internet addresses; 180 days.
- 50 refused calls in 10 minutes pause that connection, and the dashboard shows it.
- Main switch: ends all AI access at once. Tried in the gate, so that it surely works.

## How we test
| Layer | What | When |
|---|---|---|
| 1. Rules | Small tests for each rule | Every change |
| 2. **Attack tests** | Each number of the list against the real API and database; the test's name starts with it (`D2_…`). A script fails when a number has no test | Every change, in CI |
| 3. All addresses × all kinds of people | Anonymous, parent, linked device, contributor in each state, guest, author, reviewer, admin. New address without a decision → fails | Every change |
| 4. Same moment | 50 calls at once: tokens, codes, limits, publish against save, accept twice | Every change |
| 5. Random data | 10,000 broken or odd contents per format; no crash, nothing unsafe accepted; failures are kept as new cases | Every change, short; long in the gate |
| 6. **Do the tests really notice?** | Each protection is switched off once, and its test must fail | Gate |
| 7. Free attack | A fresh session with only a contributor's account and a guest key, told to break in; two hours or until nothing new | Gate |
| 8. Known tools | gitleaks, CodeQL, dependency checks, MCP Inspector | As today |

Attack tests run only against a throwaway local copy, never against the online app.

**A failed attack test stops the milestone.** It is never skipped, weakened or marked "known".

## Opening step by step
| Step | Who | Needs |
|---|---|---|
| 1 | You, on your own computer | Gate and security review passed |
| 2 | You, online | Second step at admin sign-in; the main switch tried online; backup restored once |
| 3 | One person you know, 2 weeks | Contributor terms and [their privacy part](../01-product/ai-access-spec.md#privacy-of-contributors) checked by the lawyer; an account can be deleted although its work stays (not built yet); log looked at weekly |
| 4 | Others | No open finding above low from step 3; your decision |

Recommended before step 4: a check by an independent security tester. It costs money, so you decide.

## Sources
[MCP security advice](https://modelcontextprotocol.io/docs/latest/tutorials/security/security_best_practices), [MCP authorization](https://modelcontextprotocol.io/specification/latest/basic/authorization), [OAuth security, RFC 9700](https://www.rfc-editor.org/rfc/rfc9700.html), [OWASP MCP sheet](https://cheatsheetseries.owasp.org/cheatsheets/MCP_Security_Cheat_Sheet). Read again before M16-14.
