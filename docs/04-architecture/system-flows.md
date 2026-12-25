---
category: architecture
title: "System flows"
status: living
updated: 2026-12-26
related:
  - 04-architecture/overview.md
  - 04-architecture/data-model.md
  - 05-policies/security.md
  - 01-product/child-access-spec.md
---

# System flows

How the important things happen, step by step. The whole way of a lesson on one page: [lesson journey](lesson-journey.md). When code changes a step, the diagram changes in the same commit ([rule](../07-engineering/technical-documentation.md)).

## Playing a lesson
Nothing here needs the API. Code: `features/packs`, `features/lesson-player`, `features/progress`.

```mermaid
sequenceDiagram
  actor C as Child
  participant K as Kids app
  participant P as Cache Storage
  participant W as Website or CDN
  participant I as IndexedDB
  C->>K: opens the island
  K->>W: catalog.json (network first)
  alt offline
    K->>P: last saved catalog
  end
  C->>K: starts a lesson
  K->>P: lesson.json (cache first)
  opt not on the device yet
    K->>W: load it and keep it
  end
  K->>K: check it against the lesson schema
  loop every activity
    C->>K: answers
    K->>K: check the answer, give feedback
    K->>I: event with its own UUID
  end
  K->>I: stars and completion, best result kept
  K-->>W: load the next lessons in the background
```

- **Catalog network first, packs cache first:** the catalog changes, a pack version never does.
- A file that is broken or missing never breaks play: no sound → text, no scene → plain screen.

## Drawing
A drawing stays on the device. Only the time and the number of drawings of a day are synced.

```mermaid
sequenceDiagram
  actor C as Child
  participant E as Engine (canvas)
  participant S as Drawing saver
  participant I as IndexedDB
  C->>E: stroke, undo
  E->>S: changed parts of the paper (16 tiles)
  Note over S: 2 s after the last stroke, on back,<br/>when hidden, before a break, at the time limit
  S->>I: changed tiles + small picture + dates, all in one transaction
  Note over S,I: child changed or drawing thrown away: nothing is written
```

- **Tiles:** a stroke writes the parts it touched, not the whole paper, so saving never makes drawing slow.
- **The end of the time** is looked for once a minute. The stroke is finished and saved first; then a card says that the drawing is safe.
- **In a transaction only database calls may be awaited.** Anything else, also a dynamic import, ends it in a real browser. The simulated database of the unit tests does not notice; `e2e/draw.spec.ts` does.

## Sync
Runs in the background when the app starts, comes back online or becomes visible, and after a lesson; at most every 30 seconds. After a failure it waits 30 s, then 1 min, 2 min and so on up to 10 min. Code: `features/sync` and `Features/Sync`.

```mermaid
sequenceDiagram
  participant I as IndexedDB
  participant K as Kids app
  participant A as API
  participant D as PostgreSQL
  K->>I: up to 100 events not sent yet
  K->>A: POST /sync, or /device/sync on a linked device
  A->>A: is this child yours? are the events valid?
  A->>D: add only events with an unknown id
  A->>D: merge into lesson_progress, add new events to lesson_practice
  A->>D: play time, stickers, renewals
  A->>D: read what changed since the cursor
  A-->>K: progress, stickers, access, path, new cursor
  K->>I: mark as sent, merge, keep the cursor
  Note over K,A: repeats until no event is left
```

- **Sending twice is harmless:** the device makes the id of each event, and the server skips known ones. So a lost answer is simply sent again.
- **Nobody loses anything:** both sides keep the most stars and the earliest completion.
- Refused events (for example an unknown lesson) also leave the queue, or they would block it for ever.
- If two devices write the same row at the same moment, the server tries once more, then answers `sync_conflict`, and the device tries later.

## Sign-in and sessions
Parents and staff work the same way with separate cookies. Code: `Features/Auth`, `Features/StaffAuth`, `session.ts`.

```mermaid
sequenceDiagram
  participant B as App
  participant A as API
  participant D as PostgreSQL
  B->>A: email and password
  A->>A: slowed down after 5 wrong tries
  A->>D: password hash
  A->>D: store the hash of a new refresh token
  A-->>B: access token (15 min) and HttpOnly cookie (30 days)
  Note over B: the access token stays in memory only
  B->>A: request with the access token
  A->>D: does the account still exist?
  A-->>B: answer
  Note over B,A: access token expired or app restarted
  B->>A: POST /auth/refresh with the cookie
  A->>D: mark the old token as used, in one step
  alt valid
    A-->>B: new pair
  else used less than 10 s ago
    A-->>B: refresh_superseded, another tab was faster, try again
  else used before
    A->>D: end the whole session, the token was copied
    A-->>B: signed out
  end
```

### Second step for staff
Who can publish to children or let people in needs more than a password (`Features/StaffAuth/SecondStep`): **required for admin and reviewer** except in development, optional for authors.

```mermaid
sequenceDiagram
  participant S as Studio
  participant A as API
  S->>A: POST /staff/login
  alt nothing missing, or a remembered computer
    A-->>S: session
  else set up
    A-->>S: ticket (5 min), next: code
    S->>A: POST /staff/second-step: ticket and 6 digits, or a recovery code
    A-->>S: session
  else required, not set up yet
    A-->>S: ticket (5 min), next: setup
    S->>A: setup, then setup/confirm with a first code
    A-->>S: session and 8 recovery codes; all other sessions end
  end
```

| Case | What happens | Why |
|---|---|---|
| Ticket used as access token, or for another step | Refused: other audience, and it names its step | The password alone must open nothing |
| Code used twice, also at the same moment | 400 `wrong_code`: the account is locked while the last used step is saved | Someone may look over the shoulder |
| Five wrong codes | 429, with growing waits, counted per account and not per ticket | 6 digits can be guessed otherwise |
| Rights given with a password older than 10 minutes | 403 `password_needed`; the Studio asks and repeats the call | An open Studio on an unattended computer |
| Pausing someone or switching everything off | Needs no password | Stopping must be quick |
| Phone and recovery codes lost | `reset-second-step` on the server | A way over the internet would be a way around it |

**Limit:** until the first setup the password alone is enough to do that setup. So set it up right after creating an account or resetting it.

## A child's access
Children never sign in. An adult opens the app for them ([spec](../01-product/child-access-spec.md)).

```mermaid
stateDiagram-v2
  state "Demo lessons only" as demo
  state "Open until a date" as open
  state "Waiting for an adult" as closed
  [*] --> demo
  demo --> open: adult chooses a child
  demo --> open: link code from an adult
  open --> closed: date reached, or ended by an adult
  closed --> open: adult renews, with password or grown-up PIN
```

Checked only when a screen opens, so a started lesson can be finished. It works offline; a renewal made offline is sent with the next sync, and a later decision of an adult wins.

**A child's own device:**

```mermaid
sequenceDiagram
  actor P as Parent
  participant A as API
  participant C as Child's device
  P->>A: asks for a link code
  A-->>P: 8 characters or QR code, 10 minutes, one use
  P->>C: scans or types it
  C->>A: POST /device/link
  A->>A: delete the code, store the hash of a device token
  A-->>C: HttpOnly device cookie, the child, access until
  Note over C,A: this cookie can only sync this one child
```

## From draft to published lesson
Code: `LessonTransitions.cs`, `LessonPublicationService.cs`, `PackBuilder.cs`.

```mermaid
stateDiagram-v2
  state "in review" as review
  [*] --> draft
  draft --> review: author or admin
  review --> draft: reviewer or admin, with a note
  review --> published: admin, or a reviewer who is not the author
  published --> archived: admin
```

```mermaid
sequenceDiagram
  participant S as Studio
  participant A as API
  participant D as PostgreSQL
  participant F as Pack folder
  S->>A: publish version 3
  A->>D: begin transaction, status published
  A->>A: all media there? within 800 KB?
  A->>F: pictures, sound, lesson.json, manifest.json
  A->>D: pack address and hash
  A->>F: catalog.json, made new from the database
  A->>D: commit
  Note over A,D: any failure rolls back, the version stays in review
```

If the build fails after some files were written, they stay in the folder unused. The catalog is written before the commit, so a failure in exactly that moment would leave it ahead of the database until the next publishing.

## Publishing a scene
Scenes are made by admins in the Studio (`Features/Scenes`). A scene has one draft; publishing makes the next numbered version.

```mermaid
sequenceDiagram
  participant S as Studio
  participant A as API
  participant D as PostgreSQL
  participant F as Files (packs)
  S->>A: publish, with the time of the draft it shows
  A->>A: other time: 409 scene_changed. Names, pictures, size
  A->>D: begin, add scene_version n, scene points to n
  A->>F: pictures, files.json, scene.json in packs/scenes/{slug}/v{n}
  A->>F: new packs/catalog.json
  A->>D: commit
  Note over A,D: any failure rolls back, children keep the old version
```

The new row comes before the files on purpose: of two people publishing at once only one gets the number `n`, so nobody writes into the folder of someone else. Trying again after a failure uses the same number and overwrites the unfinished folder.

### Choosing where a scene is shown
An admin gives an island or a single lesson a scene (`PUT /staff/islands/{id}/scene`, `PUT /staff/lessons/{id}/scene`; `null` takes it away). It reaches children with the next catalog, without publishing a lesson. The catalog always names the scene's current version; a lesson without its own scene uses the one of its island.

| Case | What happens | Why |
|---|---|---|
| Scene is a draft, archived or unknown | 400 `scene_not_published` | Children could not load it |
| Archiving a scene that is in use | 409 `scene_in_use` | An island would lose its scene unnoticed |
| The catalog cannot be written | The choice is taken back | The Studio must not show something children do not get |
| Choosing and archiving at once | The choice locks the scene row (`FOR SHARE`); archiving saves first, then asks who uses it | Otherwise both could succeed |
| Two changes of the catalog at once | The second waits (`pg_advisory_xact_lock` in `CatalogPublisher`) | Otherwise the later file could miss the earlier change |

## Access for AI tools
Who may work with an AI tool, and on what (`Features/AiAccess`). How a tool connects is [below](#an-ai-tool-connects).

```mermaid
sequenceDiagram
  participant P as Person
  participant A as API
  participant U as Admin (Studio)
  P->>A: POST /ai-access/requests
  A-->>P: 202, the same for a known and an unknown email
  P->>A: sign in, GET /staff/me
  A-->>P: waiting, with the check word
  P-->>U: says the check word, by phone or in person
  U->>A: approve, with check word and areas
  Note over A: 5 wrong words decline the request
  P->>A: GET /staff/me
  A-->>P: approved, with the areas
```

`AiAccessCheck` answers at every call: main switch on, person approved and not paused, and which areas. Guests have no account: they send a key, which `GuestKeyAuthentication` accepts only at `/mcp/guest`. Both addresses answer `GET` and `DELETE` with 405 to whoever has access: we offer no stream. A 401 there makes AI tools believe that their sign-in failed, and they show no tools.

| Case | What happens | Why |
|---|---|---|
| Requests or all AI access are off, also when nothing was ever set | 409 `requests_closed` | Off until the admin decides |
| 100 requests wait | 409 `too_many_waiting`; the settings row is locked meanwhile | Many calls at once cannot pass the limit |
| Email already has an account | Same steps and answer; the account is not changed, the log notes it | Nobody learns who has an account from this call |
| Unknown field in a request | 400 | Nobody can slip in a role or a state |
| Wrong check word | 400 `wrong_check_word`; the account row is locked, so every try counts | 50 tries at once are still only 5 |
| Resuming someone who waits or was declined | 409 `not_approved` | It would go around the check word |
| New password by link | All refresh tokens end, and `session_round` goes up | Access tokens already given out would work for up to 15 minutes more |
| Sign-in with the old password during that change | Refused: sign-in locks the account and compares the round | Its session would otherwise survive |

Requests without an answer go after 30 days and declined ones after 90, with the account; the security log after 180 (`AiAccessCleanup`, once a day).

### A proposal becomes a draft
```mermaid
flowchart TB
  tool["AI tool makes a scene, picture,<br/>crayons, level or idea"] --> check{"Rules of the Studio,<br/>own or library pictures?"}
  check -->|"no"| back["Answer lists every problem"]
  check -->|"yes"| open["Open proposal,<br/>nothing else changes"]
  open --> look["Admin looks and decides"]
  look -->|"declines, with a note"| note["The tool can read the note"]
  look -->|"accepts what was shown"| same{"Still the same content?"}
  same -->|"no"| look
  same -->|"yes"| newer{"Something newer<br/>than its maker saw?"}
  newer -->|"yes: asks once"| look
  newer -->|"no, or confirmed"| draft["Draft or hidden thing,<br/>its pictures join the library"]
```
Nothing is published here. The row is locked while deciding, so accepting twice makes one thing (`ProposalService.cs`).

### An AI tool connects
With the person's Studio account, in the browser (`Features/AiSignIn`). The package OpenIddict does the protocol (OAuth with PKCE); who may connect is our part.

```mermaid
sequenceDiagram
  participant T as AI tool
  participant B as Browser (Studio)
  participant A as API
  T->>A: /mcp without token
  A-->>T: 401, where the sign-in is
  T->>B: opens /connect/authorize
  B->>A: tool, way back, PKCE
  A-->>B: Studio page /connect with the request (10 min)
  B->>A: "Allow", with the normal session
  A-->>B: address with a one-time answer (1 min)
  B->>A: opens that address
  A-->>T: code (1 min), to the way back
  T->>A: /connect/token with code and PKCE proof
  A-->>T: access token (15 min), refresh token (90 days without use)
```

| Case | What happens | Why |
|---|---|---|
| Tool not in `KnownAiTools`, or another way back | Page in the Studio, nothing goes to the address that was sent | It could belong to an attacker |
| Id of a tool is a web address | Compared as text, **never fetched** | A caller could make the server open any address |
| Another port of a local address | Allowed, everything else must match | The tool takes a free port each time |
| Request changed after "Allow" | Refused: the whole text is compared with the stored one | The person allowed that request, not another |
| Code or refresh token used a second time | 400 and the connection ends, also when both come at once (`UsedTwiceHandler`) | One of the two is a copy, and nobody knows which |
| Paused, area taken away, main switch off | `/mcp` refuses at the next call (403), renewing too; after resuming the connection works again | `AiAccessCheck` is asked each time |
| New password or second step | All connections end | Like every session |
| False `Host` header | Changes no address we announce | They come from `AiSignIn__PublicOrigin` |
| Token in the address or in a form instead of the header | 401 | Addresses end up in logs and in the browser history |
| Token of the Studio at `/mcp`, or the reverse | 401 | Two kinds of token, each with its own check |

`AiSignInCleanup` removes ended connections and expired tokens once a day. Used tokens stay until they expire: they show that one was copied.

**Limit:** a bad program on the person's own computer can pretend to be a known tool. The page therefore shows the local address and asks if the person started it.

### An AI tool calls
Every call passes `McpGate` (origin, at most 512 KB, more only for pictures), the sign-in of its address, and then `ToolGuard`.

```mermaid
flowchart TB
  call["Call of a tool"] --> count{"Counted, and<br/>within the limits?"}
  count -->|"no, or counting fails"| refused["Refused, nothing runs"]
  count -->|"yes"| area{"Tool exists and<br/>belongs to an area of the person?"}
  area -->|"no"| refused
  area -->|"yes"| fields{"Only known arguments?"}
  fields -->|"no"| problem["Answer with code,<br/>places and a hint"]
  fields -->|"yes"| still{"Tool saves something:<br/>access still open?"}
  still -->|"no"| refused
  still -->|"yes, or it only reads"| run["Tool runs, with the<br/>restricted database login"]
  run --> answer["Answer, or internal_error<br/>without any detail"]
  refused --> record["Numbers: ai_call, ai_usage_day"]
  problem --> record
  answer --> record
```

| Case | What happens | Why |
|---|---|---|
| Access ends while a call is running | The call saves before the admin gets the answer, or not at all | Calls that save share a database lock (`AiAccessLock`); switching off, pausing, disconnecting, ending a key, a new password or second step and a copied token take it alone. Uploads follow the same rule |
| Counting fails | `try_again_later` | Without a count there is no limit |
| Recording fails | The call works; the log notes it | Numbers are only nice to have |
| A tool or guide of ours crashes | `internal_error`; the log has only the tool and the kind of mistake. The MCP package itself is silent | It would log every name a tool sends, which can be any text or a made-up line |
| 50 refused calls in this and the last ten minutes (admin 500) | `connection_paused` until the tool has been quiet for up to 20 minutes; one entry in the security log | A tool that repeats a refused call would go on for ever |
| Everyone together is at 5,000 calls a day | Refused for everyone except the admin | Nobody can use up the admin's day |
| Unknown argument, such as `status` | `invalid_arguments` | Leaving it out silently looks like it worked |
| A tool without `ForArea` or `ForEveryArea` | Hidden and refused, and a test fails | Forgotten means closed |
| A session of the Studio or a parent at `/mcp` | 401 without looking at it | The restricted login cannot check sessions, and need not |
| The name of a guest's tool | Shown as "said by the tool" | Nobody checks it. For connections it comes from `KnownAiTools` |

### An AI tool uploads a picture
Picture data never goes through the conversation: that would be slow and costly. The tool's own program sends the file, and it knows nothing about the connection, so **the address is the permission**.

```mermaid
sequenceDiagram
  participant T as AI tool
  participant A as API
  participant S as Storage
  T->>A: start_picture_upload (name, use, source, tool)
  A-->>T: address with a random secret, 10 minutes
  T->>A: PUT file
  A->>A: use the address up, ask again for access
  A->>A: at most 2 MB, PNG, JPG or WebP, at most 4096 points a side
  A->>A: draw it again, one picture at a time
  A->>S: new file, always WebP
  A-->>T: file name for a lesson, scene or coloring picture
```

| Case | What happens | Why |
|---|---|---|
| Address late, used, guessed, or access ended since | 404 `upload_address_not_valid`, for all the same | Nobody learns which addresses exist |
| File refused | The address is used up; the answer says why | One rule for every case, and no endless tries |
| Small file with a giant picture | Refused after reading its first bytes | Unpacking it could stop the server |
| Photo with place, camera or author | Gone, and the photo is turned upright | Only the drawn points are kept |
| Many pictures at once | They wait for each other | One can take 85 MB of memory |
| A picture was reviewed | It never changes; a new upload is a new file | What was approved is what children get |
| 50 MB that nothing uses (admin 500) | `too_many_waiting_uploads` | Nobody fills the disk |

Code: `Features/Media/Uploads`, `Features/Media/Pictures`.

Limits: `CallLimits.cs`, from the [spec](../01-product/ai-access-spec.md#limits). A person's connections share one count.

## Content from the repository
The 83 lessons live in Git and take two ways.

```mermaid
flowchart LR
  seed["content/seed<br/>content/catalog.json"] --> check["Validator<br/>lesson schema and content rules"]
  check --> packs["build-packs"]
  art["content/art"] --> packs
  scenes["content/scenes"] --> packs
  scenes -- "only new ones" --> import
  coloring["content/art-corner"] --> packs
  coloring -- "only when empty" --> import
  packs --> site["apps/kids/public/packs<br/>what children play today"]
  seed --> import["import-catalog"]
  art --> import
  import --> db[("PostgreSQL<br/>for the Studio, sync, parent area")]
```

Both come from the same files, so lesson names and versions agree. The import can be repeated safely. The Art corner is filled once; then the Studio owns it and publishes `packs/art-corner/art-corner.json` itself: pictures first, the file last, so a failed copy leaves the old one complete. A scene is imported once, published and in use as in `content/catalog.json`; its pictures get names like `scene-forest-background.webp`, because the media library is one folder. Later imports change neither the scene nor where it is used.
