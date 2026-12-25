---
category: delivery
title: "M16-16 Second step for the admin sign-in"
status: done
updated: 2026-12-25
related:
  - 08-delivery/m16-plan.md
  - 05-policies/ai-access-security.md
id: M16-16
milestone: M16
feature: M16-FA
type: build
wave: 4
depends_on: [M16-01]
model: main
owns: [api/, packages/api-client/, apps/admin/src/features/session/, apps/admin/src/locales/]
---

# M16-16 Second step for the admin sign-in

## Goal
A stolen password alone cannot publish to children or let people in.

## How it works
- Setup in the Studio: scan a code with an authenticator app (any, free), type the 6 digits once, and save 8 one-time recovery codes.
- Sign-in: password, then the 6 digits. "Remember this computer for 30 days" is possible.
- Required for admin and reviewer when the app runs online; optional on your own computer. Not for contributors, who cannot publish.
- **Password again** (valid 10 minutes) for: approving a person, making a guest access, a password link, changing rights, the main switch to "on".

## Rules
- Standard TOTP (RFC 6238), tested with the numbers in that document. The secret is encrypted in the database with a key from `.env`; recovery codes are hashed.
- A code works once; 5 tries, then the per-account limit of M16-15.
- Between the two steps there is only a 5-minute ticket that opens nothing else.
- Lost phone and codes: a command on the server, `reset-second-step`, like `create-staff`. No way over the internet.
- The code picture is made in the Studio itself; the secret is never sent to another service.
- Texts EN and VI: "Enter the 6 digits from your app" / "Nhập 6 số trong ứng dụng của bạn", "Recovery code" / "Mã khôi phục", "Remember this computer for 30 days" / "Ghi nhớ máy này trong 30 ngày", "Enter your password again" / "Nhập lại mật khẩu" (`TODO(review-vi)`).

## Tests to write
A8 in full: password only; code used twice, old, guessed; ticket used elsewhere; recovery code twice; sensitive actions without a new password; reviewer; the command.

**Attack tests of this card:** A8 ([list](../../../05-policies/ai-access-security.md#attack-list)). The card is done only when they pass.

## Static checks
`dotnet build` without warnings, `dotnet format --verify-no-changes` → exit 0. Then `pnpm api:generate` and commit the client. `pnpm typecheck`, `pnpm lint`, `i18n-check` skill.

## Report
**Done (2026-12-25).** Everything of the card. Attack tests A8 pass, with the numbers of RFC 6238. Walked through in a browser with a real server: setup, recovery code, remembered computer, new phone, both languages; no call to another host.

- In the Studio: "Sign-in safety" in the menu, for all staff. `usePasswordAgain` asks for the password and repeats the call; M16-07 uses it for approving, guests, links and settings.
- Setting it up ends all other sessions, because they had only a password.
- Wrong codes and admin sign-ins are in the security log.
- **Limit:** until the first setup the password alone is enough to do it. Set it up right after creating an account ([flow](../../../04-architecture/system-flows.md#second-step-for-staff)).
- **Before going online:** make `SecondStep__Key` and keep a copy outside the server.
- Vietnamese texts are drafts: `TODO(review-vi)`.
