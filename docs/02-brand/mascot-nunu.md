---
category: brand
title: "Mascot: Nunu the capybara"
status: in-progress
updated: 2026-12-23
related:
  - 02-brand/naming-and-trademark.md
  - 00-ideas/DreamyLearn_Session_Summary.md
---

# Mascot: Nunu the capybara 🦫🌱

## Why a capybara
Capybaras are famous for being calm and friends with every animal. That matches our core UX rule: **no pressure, always kind feedback**. They are also very popular with kids in Vietnam right now.

## Name: Nunu
- Short, two syllables, easy for both Vietnamese and English children to say.
- Vietnamese *"nụ"* means flower bud, which ties to the *Grow* in *Play • Learn • Grow*.
- **Known overlaps:** "Nunu" is a *League of Legends* character and a preschool YouTube channel (*NuNu TV*). Keep Nunu's look clearly different from both, and include the name in the [trademark check](naming-and-trademark.md).
- Names rejected: Capy/Capi (crowded: several kids apps already use it), Momo (tied to a scary meme), Pipo (too close to the *Pepi* and *Papo* kids brands), Bo/Bô (reads as "potty" in Vietnamese).

## Personality
- Calm, patient, curious, never stressed. Celebrates small wins.
- Never shames, never rushes, never uses timers or pressure.
- Catchphrase: EN *"Slow and steady — we can do it!"* / VI *"Từ từ thôi, mình làm được!"*

## Role in the app
| Moment | What Nunu does |
|---|---|
| Open the app | Waves: *"Hi Minh! Ready to explore today?"* |
| World map | Stands on an island: *"Let's go to Math Island!"* |
| In a lesson | Reads the question aloud |
| Correct answer | Jumps and claps: *"Great job!"* |
| Wrong answer | Stays kind: *"Almost! Let's try again."* |
| Lesson finished | Hands over the stars |
| Loading | Sleeps peacefully |

The child is the **explorer** (their own avatar), and Nunu is their **companion**.

## Look (original design)
- Chubby baby capybara, soft rounded 3D cartoon shapes, warm brown fur, big friendly eyes.
- Dusty-blue explorer backpack + warm muted-mustard scarf; **a tiny soft blue-gray bird sits on its head**. All colors muted (see [color & eye comfort](color-and-eye-comfort.md)).
- Must not resemble existing capybara characters (e.g. Japan's *Kapibara-san*, other capybara apps).

### Outfits
The outfit belongs to the **scene** of a lesson: one item for the head or face, a scarf color and a backpack color, chosen from fixed lists ([M13 plan](../08-delivery/m13-plan.md)). The table is a list of ideas for later items, no longer a rule per island.

| Island | Outfit |
|---|---|
| Language | Reading glasses 👓 |
| Math | Builder helmet ⛑️ |
| Science | Goggles 🥽 |
| Logic | Puzzle cap 🧩 |
| Stories | Cosy pyjamas 🌙 |

### Pose set
Wave · point · clap/jump · thinking · encouraging thumbs-up ("try again") · sleeping (loading screen) · standing

**New from M13:** listen · look · count · carry · arrange · jump · dance · proud · heart · idea ([when each is used](../08-delivery/m13-plan.md#nunus-poses)). Never a sad or disappointed face.

The same poses are used as the four stickers ([decision log](../06-decisions/decision-log.md)).

## Art production
AI-generated + manual cleanup for the MVP; hire an illustrator or 3D artist when there is budget or an investor. Keep a log of the prompts and tools used for every published image. Lesson pictures have helper tools and a prompt log (`content/art/prompt-log.jsonl`): see the [art README](../../content/art/README.md) and the [decision log](../06-decisions/decision-log.md).

### Starter AI prompt (character sheet)
> Original 3D cartoon mascot character sheet for a children's learning app (ages 6–8): a cute, chubby baby capybara named Nunu, soft rounded shapes, warm brown fur, big friendly eyes, gentle smile. Wears a small dusty-blue explorer backpack and a muted mustard scarf; a tiny soft blue-gray bird sits on its head. Calm, kind, curious personality. Show front, side and back views plus 6 poses: waving, pointing, clapping happily, thinking, encouraging thumbs-up, sleeping. Soft diffuse lighting, **muted low-saturation pastel colors** (soft blue-gray bird, warm muted mustard scarf, dusty blue backpack), gentle contrast, plain warm off-white background (#FAF7F2), consistent character design, no text.

Colors: art must follow the calm palette in [color & eye comfort](color-and-eye-comfort.md). v1 is a bit saturated, so v2 should use softer, muted tones.

## Character sheet versions

### v1: `assets/nunu-character-sheet-v1.png` (2026-12-15, AI-generated)
![Nunu character sheet v1](assets/nunu-character-sheet-v1.png)

**Good:** the design stays consistent across all 9 poses (front/side/back, wave, point, clap, think, thumbs-up, sleep). The scarf, backpack and bird read clearly, the 3D cartoon style matches the brand, and the personality is warm and calm.

**Fix in v2:**
1. **Looks like a bear cub.** Real capybaras have a **boxy, longer head with a flat, blunt snout** and **small ears set high**. v1 has round bear ears and a short snout. Prompt addition: *"boxy rectangular head, long flat blunt capybara snout, tiny rounded ears set high on the head"*.
2. **Tail in the back view.** Capybaras have almost no visible tail, so remove it. Prompt addition: *"no tail"*.
3. **The bird changes.** In the thumbs-up pose it has a green belly; elsewhere it is blue and white. Keep it identical everywhere. Prompt addition: *"the same small soft blue-gray bird with a white belly in every pose"*.
4. **The backpack changes in the sleeping pose** (different straps, extra grey/green pouch). Prompt addition: *"identical dusty-blue backpack in every pose"*.

**Next step:** done, see v2.

### v2: `assets/nunu-character-sheet-v2.png` (2026-12-16, AI-generated; approved)
![Nunu character sheet v2](assets/nunu-character-sheet-v2.png)

**Prompt:** the starter prompt plus all v1 fixes, a 3×3 grid layout, "at most 4 main hues" and "no text, no letters, no symbols, no question marks, no zzz, no sparkles". Negative prompt: *bear, round bear ears, short snout, tail, neon, saturated colors, bright yellow, sky blue, text, letters, symbols, pure white background, green bird, extra pouches*. Tool: not recorded.

**Good:** all four v1 fixes landed. The side view shows a clear capybara: boxy head and a long, flat, blunt snout. The back view has no tail. The bird (blue-gray, white belly), the mustard scarf and the dusty-blue backpack with brown buckles are identical in all 9 poses, including sleeping. The colors are muted (4 main hues) on a warm off-white background, and there is no text and there are no symbols.

**Fix in v3 (optional):**
1. In the front views the ears are still a bit large and round, and the head is rounder than in the side view. Prompt addition: *"tiny ears set high, boxy head in the front view too"*.
2. The image tool's sparkle watermark sits in the bottom-right corner. Crop it out when cutting poses from the sheet.

## Logo and app icon versions

### v1: `assets/logo-v1.png` and `assets/app-icon-v1.png` (2026-12-16, AI-generated; approved)
![Logo v1](assets/logo-v1.png)
![App icon v1](assets/app-icon-v1.png)

**Prompts:** made with the v2 character sheet as the reference image. **Logo:** Nunu sitting behind an open book, on warm off-white, with no text (the wordmark is set separately in the heading font (Baloo 2), so the working name "DreamyLearn" stays easy to change; see [naming](naming-and-trademark.md)). **App icon:** a head-and-shoulders portrait on flat soft dusty blue (`#DCEAF2`) with a ≥ 10% margin and no text. Negative prompt: *bear, round bear ears, short snout, tail, neon, saturated colors, text, letters, watermark*. Tool: not recorded.

**Good:** the same Nunu as sheet v2 (bird, scarf, backpack). Calm colors. The icon reads clearly at 48 px, and the face and the bird stay inside the round maskable crop (80% safe circle).

**App files:** `apps/kids/public/icon-192.png` and `icon-512.png` are made from `app-icon-v1.png` with the image tool's corner watermark filled with the background color (the masters are kept as delivered) and saved as palette PNGs (130 KB for 512 px). `icon-512.png` is also the `maskable` icon in the PWA manifest.

**Fix in v2 (optional):** in both images the ears are still a bit large and round (same note as sheet v3). A transparent-background logo would make placing the wordmark easier.

## World map and island versions

**Style rule:** maps, islands and scene backgrounds use a soft **2D hand-drawn watercolor storybook** style; Nunu and other characters stay **3D cartoon** and stand in front of them. The flat, quiet backgrounds keep the focus on Nunu and the lesson ([decision log](../06-decisions/decision-log.md)).

### v1: `assets/world-map-v1.png` and `assets/island-<subject>-v1.png` (2026-12-16, AI-generated; approved)
![World map v1](assets/world-map-v1.png)

| Island | File | Landmark |
|---|---|---|
| Language | [island-language-v1.png](assets/island-language-v1.png) | Open book on a hill, reading tree with lanterns, bench |
| Math | [island-math-v1.png](assets/island-math-v1.png) | Tower of wooden building blocks with a small crane |
| Science | [island-science-v1.png](assets/island-science-v1.png) | Domed glass greenhouse, telescope on a deck |
| Logic | [island-logic-v1.png](assets/island-logic-v1.png) | Lavender puzzle-piece hill, hedge maze |
| Stories | [island-stories-v1.png](assets/island-stories-v1.png) | Cosy cottage under a willow holding a crescent moon |

**Prompts:** world map first (five islands joined by a dotted sandy path, landmark tints from [color & eye comfort](color-and-eye-comfort.md), empty sea and sky for UI, no characters), then each island alone with the map as the reference image. Style lock and negative prompt from the [brand-art skill](../../.claude/skills/brand-art/SKILL.md) (no text, no symbols, muted colors). Tool: not recorded. Sizes: map 2688×1512, islands 1728×2304 (portrait).

**Good:** calm, muted colors on a pale sea; each island reads in its marker tint; the five landmarks are easy to tell apart at phone size; no text (the book pages only show scribble lines); lots of empty space for titles and buttons; the map and the single islands match.

**Fix in v2 (optional):**
1. The image tool's sparkle watermark sits in the bottom-right corner of every image. Fill it with the sea color in the derived app files (M1-05 pipeline).
2. The sea is slightly cyan compared with the `primary-soft` tint; fine behind UI, but a warmer, grayer sea would sit closer to the palette.
3. The Logic maze hedges are a fairly strong green next to the lavender; prompt addition: *"sage-green hedges, muted"*.
