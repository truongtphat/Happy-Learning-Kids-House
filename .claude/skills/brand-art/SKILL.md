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
