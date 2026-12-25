---
category: brand
title: "Color palette & eye comfort"
status: decided
updated: 2026-12-23
related:
  - 02-brand/ux-ui-guidelines.md
  - 02-brand/mascot-nunu.md
---

# Color palette & eye comfort

**Decision:** a **calm, low-saturation, mostly neutral** palette. Color is used sparingly and only where it carries meaning (an action, a reward, which island). This **replaces the bright palette** in the [session summary](../00-ideas/DreamyLearn_Session_Summary.md) §7.

## Why
- Bright, highly saturated and varied colors compete with the lesson for attention and tire the eyes faster.
- Children aged 6–8 focus best on screens with **one clear focal point**.
- **About myopia (honest note):** research links childhood myopia mainly to **long periods of close-up work, short viewing distance and too little time outdoors**, more than to color itself. So we protect children's eyes in two ways: calm colors to reduce visual fatigue and distraction, and **eye-health features** (§4) that address the real risk factors.

## Palette (WCAG-checked)

### Neutrals: 60–90% of every screen
| Token | Hex | Use | Contrast |
|---|---|---|---|
| `paper` | `#FAF7F2` | App background: warm off-white, less glare than pure white | – |
| `card` | `#FFFDF9` | Cards, panels | – |
| `surface-muted` | `#F1ECE3` | Sections, disabled backgrounds | – |
| `desk` | `#E9DFCE` | The desk around the paper in the Art corner | – |
| `border` | `#DDD5C8` | Dividers, card outlines (decorative only) | – |
| `ink` | `#2F3437` | Main text: soft charcoal, not pure black | 11.8:1 on paper ✅ AAA |
| `ink-soft` | `#5B6166` | Secondary text | 5.9:1 ✅ AA |

### Functional accents: ≤ 10% of a screen
| Token | Hex | Use | Contrast |
|---|---|---|---|
| `primary` | `#3A7699` | **The one color for actions**: main buttons, links, focus ring | White text on it 5.0:1 ✅; on paper 4.6:1 ✅ |
| `primary-soft` | `#DCEAF2` | Selected states, gentle highlights | Ink on it 10.3:1 ✅ |
| `reward` | `#F2CB6B` | **Only** stars and rewards | Ink on it 8.1:1 ✅ |
| `success` | `#4F8A5F` | Correct-answer icon and border only (not text) | 3.8:1 ✅ non-text |
| `success-soft` | `#E3F0E5` | Background of a "correct" message (ink text) | 10.7:1 ✅ |
| `retry` | `#B86E45` | "Try again" icon and border only. **Soft apricot, never alarming red** | 3.7:1 ✅ non-text |
| `retry-soft` | `#F7E5D9` | Background of a "try again" message (ink text) | 10.3:1 ✅ |

### Island identifiers: small markers only
Muted tints, used only on the island landmark, its card's edge or icon, **never as full-screen backgrounds**:
Language `#7FA6C4` · Math `#D2B26E` · Science `#8FB48D` · Logic `#A99CC8` · Stories `#CF9E91`

## Rules
1. **60-30-10:** about 60% neutral background, 30% cards/surfaces, ≤ 10% accent. **Exception:** on the welcome, map, island and lesson-end screens the approved art may fill the screen; text there always sits on a plain card. **The drawing desk** shows crayons, size dots and what the child painted in any color: crayons are the material, not the interface. Everything else on the desk uses the palette, and the desk and the paper stay calm. **Lesson screens** may have a calm scene with muted colors around the lesson; the question, objects and answers always sit on one plain card, and the scene is still while the child thinks.
2. **At most 2 accent colors per screen** (besides neutrals and the island marker). One `primary` action per screen.
3. **Meaning never depends on color alone:** pair it with an icon, shape, text or sound (✓ / ↻, a star shape), which also supports color-blind children.
4. **Text:** always `ink` or `ink-soft` on light neutrals or soft tints. Never colored text on colored backgrounds.
5. **No** neon, pure `#000`/`#FFF` full screens, gradients behind text, flashing, or patterned backgrounds behind lesson content (the card stays plain, also over a scene).
6. **Illustrations** use the same muted, soft-light style, so the art doesn't overpower the lesson (see [mascot](mascot-nunu.md)).
7. **Calm evening mode** (later): a warm, dimmer variant that follows the system dark-mode setting.

## 4. Eye-health features (product rules)
| Feature | Detail |
|---|---|
| **Gentle break reminder** | After ~15 minutes of play, Nunu says *"Let's rest our eyes! Look at something far away 👀"* with a 20-second friendly pause animation. Not punishing; the child continues afterwards |
| **Daily time limit (parent setting)** | Optional, set in the parent area; Nunu says goodbye kindly when it is reached |
| **Short lessons** | 3–5 minutes each, which builds in natural breaks |
| **Readable from a distance** | Large text and targets (see [UX/UI guidelines](ux-ui-guidelines.md)), so children don't lean close to the screen |
| **Calm motion** | No flicker, no constant animation; `prefers-reduced-motion` respected |
| **Parent tips** | Parent area shows short eye-care tips (distance, light, outdoor time) |
