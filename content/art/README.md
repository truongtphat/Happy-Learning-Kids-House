# Lesson art

Put finished pictures here, one file per picture item:

- File name: `<slug>.webp`, where the slug is the English label in lowercase with spaces as `-` (for example `ice-cream.webp`).
- Get the list of needed slugs with `pnpm --filter @dreamylearn/content art-needs`.
- Size: 512 × 512 px, 40 KB or less.
- Original art only, following the brand-art skill rules. No copied or third-party art.

Then run `pnpm --filter @dreamylearn/content apply-art`. It sets `image` on each matching item in `seed/<lessonId>/lesson.json` and copies the picture into that lesson's folder. Items without a picture keep their emoji, so art can arrive in parts. Running it again is safe, and it also copies over any picture you replaced in `art/`.

## Making pictures with Cloudflare Workers AI (automatic, free tier)
`pnpm --filter @dreamylearn/content cloudflare-art [slug ...]` (no slug = every missing one; `--force` redoes existing). It calls FLUX.1 schnell with the prompts in `prompts.json`, removes the plain white background (flood-fill from the edges, so the picture is transparent like the others), resizes to 512 px, saves `art/<slug>.webp` (≤ 25 KB) and logs the prompt in `prompt-log.jsonl`. Add `--out=<folder>` (for example `--out=.local/art-review`) to write somewhere else for review: it then touches neither `art/` nor the prompt log. Needs `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` in the git-ignored `.env`. It has no reference-image option, so the style comes from the prompt alone. Review every result before `apply-art`.

## Pictures made by hand (Gemini or any tool)
Save each download as `<slug>.png` (or `.jpg`) in one folder, then run `pnpm --filter @dreamylearn/content convert-art <folder>`. It covers the corner watermark, resizes to 512 px, makes the plain background transparent, fits the file under 25 KB, saves `art/<slug>.webp` and logs it. Existing pictures are skipped unless you pass `--force`; `--out=<folder>` writes elsewhere for review; `--no-watermark-cover` skips the corner fix for tools that add no watermark.

**Which tool for which picture:** pictures that must match the current watercolor set (people, body parts, animals) are best made in Gemini with a current picture such as `dad.webp` attached as a style reference. FLUX on Cloudflare is fine for simple objects.

## Making pictures with Gemini (semi-automatic)
Prompts live in `prompts.json` (one shared style plus one subject line per slug). Run `pnpm --filter @dreamylearn/content gemini-art [slug ...]` (no slug = all missing ones; `--force` redoes existing files).

It opens Chrome with its own profile in `.local/` (git-ignored). The first run waits for you to sign in to Gemini yourself; the sign-in is kept for later runs. For each slug it types the prompt, waits for the image, reads it from the page, cleans the corner watermark, resizes to 512 px and saves `art/<slug>.webp` (≤ 25 KB). Raw downloads stay in `.local/gemini-raw/`. It also uploads a reference picture first and tells Gemini to copy only its style, not its subject (`reference` in `prompts.json`, currently `cat.webp`; override with `--reference=<file in art/>` or `--no-reference`), and appends the prompt, reference, date and tool to `prompt-log.jsonl` (the prompt log the mascot doc asks for). Add `--out=<folder>` to write somewhere else for review: it then touches neither `art/` nor the prompt log. Look at every result before `apply-art` (brand-art skill checklist).

To use the Chrome you already have open, go to `chrome://inspect/#remote-debugging` there, check "Allow remote debugging for this browser instance", add `--attach`, and approve Chrome's prompt within 2 minutes. The tool works in its own tab, keeps your download settings and disconnects at the end without closing Chrome. While it is on, programs on this computer can ask to control that browser, including its signed-in sites, so switch it off afterwards. For a separate Chrome started with `--remote-debugging-port=9222` and its own `--user-data-dir`, use `--attach=http://localhost:9222`.

The page selectors at the top of `scripts/gemini-art.ts` may need a tweak when Gemini changes its layout. Using the Gemini website this way may not be allowed by Google's terms: check before relying on it for published art.
