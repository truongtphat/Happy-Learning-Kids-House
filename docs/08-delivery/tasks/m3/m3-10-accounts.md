---
category: delivery
title: "M3-10 Accounts: Cloudflare, server, R2 bucket"
status: todo
updated: 2026-12-17
related:
  - 04-architecture/hosting.md
  - 05-policies/security.md
  - 08-delivery/roadmap-tasks.md
id: M3-10
milestone: M3
feature: M3-FD
type: user
wave: 1
depends_on: []
model: user
owns: [docs/04-architecture/hosting.md]
---

# M3-10 Accounts: Cloudflare, server, R2 bucket

## Goal
You create the cloud accounts the first deploy needs (M3-11), with the security basics on. Nothing here is coded by an agent, and **no secret is ever pasted into the repo, a doc or chat**.

## Steps (you do these)
1. **Cloudflare:** create the account, turn on two-factor authentication, add or buy the domain. Create a **Pages** project (name `dreamylearn-kids`, no build connection needed yet) and a **Tunnel** (Zero Trust → Networks → Tunnels; keep the tunnel token private).
2. **R2:** create a private bucket `dreamylearn-packs`. Create an **API token scoped to that bucket only** (object read/write). Keep the keys private.
3. **Server:** one small Linux VPS (Hetzner or Oracle free tier; see [hosting](../../../04-architecture/hosting.md) for the options). Use SSH **key** login only (disable password login), turn on automatic security updates, keep **no inbound ports open** except what the Tunnel needs (none), install Docker.
4. **GitHub:** repo → Settings → Secrets and variables → Actions: add the deploy secrets later when M3-11 asks for them. Turn on **secret scanning + push protection** and Dependabot alerts if not already on.
5. Tell the orchestrator the **non-secret** facts so they can be recorded in `hosting.md`: domain name, VPS provider and region, Pages project name, R2 bucket name.

## Acceptance criteria
- [ ] Two-factor authentication on for Cloudflare and GitHub
- [ ] Tunnel, Pages project, R2 bucket and VPS exist; SSH is key-only
- [ ] Non-secret facts reported; no token, key or password written anywhere in the repo

## Report (filled in by the orchestrator)
- **Summary:**
- **Follow-ups:**
