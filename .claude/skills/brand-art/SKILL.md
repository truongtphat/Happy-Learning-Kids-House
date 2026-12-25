---
name: brand-art
description: Write AI image prompts for and review DreamyLearn art (Nunu the capybara mascot, islands, world map, icons, rewards), and version the results. Use whenever the user wants new artwork, shares a generated image, or asks for feedback on a character sheet or illustration.
---

# Brand art

Source of truth: `docs/02-brand/mascot-nunu.md` (look, outfits, poses, starter prompt, known fixes) and `docs/02-brand/color-and-eye-comfort.md` (calm palette, island marker colors). Read the mascot doc before writing a Nunu prompt.

## Writing a prompt
Build it from the starter prompt in the mascot doc, then add:
- **Every open "Fix in vN" item** from the latest version section, so old mistakes don't come back.
- The style lock: *original 3D cartoon, soft rounded shapes, soft diffuse lighting, muted low-saturation colors, gentle contrast, warm off-white background, consistent design, no text*. Avoid neon, high saturation, busy patterns and many competing colors: the art must stay calm behind lesson content.
- For maps, islands and scene backgrounds: swap "original 3D cartoon" in the style lock for *soft 2D hand-drawn watercolor storybook illustration* (characters stay 3D; see the mascot doc's style rule), and use no characters in the background. Add the island's landmark from the docs (outfits belong to scenes and are added by the app, so draw Nunu with the standard scarf and backpack), and leave space for UI (title, buttons).

Never reference or imitate existing brands or characters (KeyJoy, other capybara apps, League of Legends' Nunu).

## Making lesson pictures (content/art)
Use `content/art/prompts.json` (shared watercolor style + one subject per slug) and the tools in `content/art/README.md`: Gemini by hand + `convert-art` for pictures that must match the current set, `cloudflare-art` for simple objects. Always review first with `--out=<folder>` (it touches neither `art/` nor the prompt log), then run `apply-art`. Stage art files by name, never a whole folder.

## Nunu poses and lesson scenes
- **Pose:** cut out, 480 px high, feet on the lower edge, ≤ 25 KB, `apps/kids/public/art/nunu/<pose>-v1.webp`. Draw the scarf outline into `packages/image-pipeline/nunu-outlines.json` (pose pixels), run `pnpm --filter @dreamylearn/image-pipeline nunu-layers <artDir> <pose>`, then add size and eye position in `apps/kids/src/shared/ui/nunu.ts`. Check every outfit color by eye: gaps in the scarf and color on the chest are the usual faults.
- **Scene:** made in the Studio ([guide](../../../docs/03-content/making-scenes.md)); it sizes the pictures and removes the white. Only the scenes a new database starts with are files: `content/scenes/<id>/` with `scene.json`, `background.webp` (1600 px wide, no movement or characters in it) and friends (512 px); ≤ 200 KB in all. The lower half must work cut to an upright phone: look for straight edges there. Raise `version` once a scene is published, then `pnpm --filter @dreamylearn/content validate`.
- Show the result with `pnpm --filter kids e2e:demo` (videos in `apps/kids/demo-results/`).

## Coloring pictures (Art corner)
- Prompt and wishes: `docs/08-delivery/tasks/m14/m14-01-coloring-pictures.md`. Black lines on white, at least 8 px thick at 1400 px, big closed shapes, no gray, no text.
- One picture for now: add it in the Studio (Art corner → Pictures), which cleans a scan and hides it until it has both names.
- For every new installation: `content/art-corner/pictures/<id>-<N>.webp` (1400 × 1400, only the lines, ≤ 100 KB) plus an entry in `content/art-corner/art-corner.json`. A changed picture gets the next number, because drawings on devices keep the old one.

AI tools of other people read the short versions of these rules in `api/src/DreamyLearn.Api/Features/Mcp/Guides/art.md` and `scenes.md`: change both together.

## Reviewing an image
Check, and report only what fails:
1. Clearly a **capybara**: boxy head, long flat blunt snout, tiny high ears, no tail (not a bear).
2. Same Nunu in every pose: scarf, backpack, and the same soft blue-gray bird with a white belly.
3. Calm and muted (no oversaturated or neon areas, ≤ 3–4 main hues), matches the palette; readable at small (icon) size.
4. Kid-friendly: no scary expressions, no text artifacts.

## Saving a version
1. Save the image as `docs/02-brand/assets/<subject>-v<N>.png` (the next free number).
2. Add a `### vN` section to the mascot (or relevant brand) doc: image link, **Good**, **Fix in vN+1** with prompt additions.
3. Follow the `project-docs` skill for `updated` and the docs check.
