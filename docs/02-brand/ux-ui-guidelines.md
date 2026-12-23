---
category: brand
title: "UX/UI guidelines (mobile, iPad, desktop)"
status: decided
updated: 2026-12-23
related:
  - 02-brand/color-and-eye-comfort.md
  - 05-policies/child-safety-and-privacy.md
  - 07-engineering/coding-standards.md
---

# UX/UI guidelines

**Goal:** a 6–8-year-old can use DreamyLearn **alone**, on a phone, an iPad or a computer, without getting lost or confused. Every screen is clear, calm and has one obvious next step.

## 1. Core principles
1. **One screen, one task, one primary action.**
2. **Show, don't write:** icons + short words + audio. Many children can't read fluently yet.
3. **Always know where you are and how to go back.**
4. **Consistent:** the same button in the same place does the same thing on every screen.
5. **Forgiving:** no dead ends, no harsh errors, no lost progress.
6. **Calm:** see [color & eye comfort](color-and-eye-comfort.md).

## 2. Devices & responsive layout
Design **tablet-first** (iPad is the main device for this age), then adapt to phone and desktop.

| Breakpoint | Width | Typical devices | Layout |
|---|---|---|---|
| `phone` | < 640 px | iPhone SE → Pro Max, Android phones | One column; the child swipes across the world map; lesson choices in one row, or 2×2 for four pictures |
| `tablet` | 640–1199 px | iPad mini, iPad, iPad Air (portrait 744–834, landscape 1024–1194) | Map fills the screen; panels below (portrait) or beside it (landscape); lesson choices in one row |
| `desktop` | ≥ 1200 px | Laptops, desktops | Content centered with a max width (~1200 px); never stretched edge to edge; same touch-sized controls (many kids use touchscreens and trackpads) |

- Support **portrait and landscape**; nothing breaks on rotation.
- Respect **safe areas** (notch, home indicator) with `env(safe-area-inset-*)`.
- Use dynamic viewport units (`dvh`), not `100vh` (iOS Safari bug).
- **iOS/iPadOS audio** only starts after a user tap, so a lesson starts with a "Start ▶" tap that unlocks audio.
- No hover-only interactions; everything works with **touch, mouse and keyboard**.

### Test matrix (every UI milestone)
iPhone SE (375×667) · iPhone 15 (393×852) · mid-range Android (360×800) · iPad mini (744×1133) · iPad 10th gen (820×1180, both orientations) · laptop (1366×768) · desktop (1920×1080). Playwright runs the main journeys on phone, tablet and desktop projects.

## 3. Touch targets & buttons
| Item | Rule |
|---|---|
| Minimum target | **56 × 56 px** for children's controls (above the 44–48 px adult guidelines, because young children tap less precisely); answer choices **≥ 96 px** |
| Spacing | ≥ 12 px between targets. Exception: ≥ 8 px in matching and ordering on phones, so four pairs fit in one row with targets still ≥ 56 px |
| Primary button | Filled `primary`, white label + icon, large (≥ 56 px tall). **Only one per screen** |
| Secondary | Outline or soft fill; never competes with the primary |
| Label | Icon + 1–2 words ("▶ Start", "→ Next"); the label is also spoken on long-press/focus if audio hints are on |
| States | Clear pressed (scale down slightly), focus (thick `primary` ring), disabled (muted + not tappable); never color-only |
| Placement | Main action at the bottom (center on phone, bottom-right on tablet/desktop), where thumbs and eyes expect it, and in the same place on every screen |

## 4. Text & typography
| Item | Rule |
|---|---|
| Fonts | Headings **Baloo 2**, body **Nunito** (both with Vietnamese glyphs; Fredoka was dropped because it has none) |
| Size (child UI) | Body ≥ **20 px** on phone, **22–24 px** on tablet/desktop; lesson prompts ≥ 28 px; headings 32–48 px |
| Answers | All answers of one question use the same text size, so none stands out |
| Line height | 1.5 (1.6 for Vietnamese, because of diacritics stacked above/below letters) |
| Length | Short sentences, ≤ ~8 words for children; ≤ 60 characters per line |
| Style | Sentence case; no ALL CAPS; no italics for children's text; left-aligned (center only short titles) |
| Scaling | Layout works with browser text zoom up to 200% |
| Audio | Every instruction has a 🔊 replay button and is read aloud automatically (can be turned off) |

## 5. Navigation
- **Shallow:** Map → Island → Lesson. At most **3 levels** for children.
- **Always visible:** one way back, in the top-left corner of every child screen: ← *Back*, or *Map* on an island.
- **No bottom navigation.** The map has a *Stickers* button in the top-right corner, and a bar at the bottom that offers the next lesson.
- **"You are here":** Nunu stands on the current island/level; the current level is highlighted on the path.
- **Leaving a lesson:** asks once in a friendly way ("Leave the lesson? Your stars are saved ⭐"); progress is never lost.
- **Parent area** is separate, behind the parent gate, with an adult style (smaller text allowed, ≥ 16 px).
- Coming-soon islands look calm and friendly ("Coming soon! 🌱"), never like locked or punishing content.

## 6. Feedback & motion
- **Immediate feedback** (< 100 ms visual response to every tap).
- **Correct:** soft green check + short sound + Nunu claps; then move on automatically or with a big "Next".
- **Incorrect:** soft apricot ↻ + "Let's try again!" + a hint after the 2nd try; never a red ✗, buzzer or score loss.
- **Celebrations:** after a right answer the scene and Nunu may move for about 4 s, then everything is still again. It never covers the card and never delays Next. At lesson completion and rewards ≤ 2 s.
- **Motion:** gentle (≤ 300 ms transitions), purposeful, no constant looping animations on lesson screens; all non-essential motion is off under `prefers-reduced-motion`.

## 7. Accessibility (WCAG 2.2 AA minimum)
- Contrast: text ≥ 4.5:1, large text and UI parts ≥ 3:1 (the palette is pre-checked).
- Full keyboard support with a visible focus ring; logical focus order.
- Screen-reader labels on all icons and choices (EN/VI).
- Captions/text for every audio prompt; nothing depends on sound alone.
- Drag-and-drop activities always have a tap-to-select alternative.

## 8. Review checklist (every UI task)
Used by the orchestrator and the `ux-review` skill:
- [ ] Works on phone, tablet (both orientations) and desktop widths
- [ ] One primary action; one way back, in the top-left corner
- [ ] Targets ≥ 56 px (choices ≥ 96 px), spacing ≥ 12 px
- [ ] Text sizes and lengths within the rules; EN and VI both fit without overflow
- [ ] Only palette tokens; ≤ 2 accent colors; meaning not by color alone
- [ ] Audio for instructions; captions available
- [ ] Keyboard + screen-reader usable; reduced motion respected
- [ ] Kind feedback; no dead ends
