# Lesson art

Put finished pictures here, one file per picture item:

- File name: `<slug>.webp`, where the slug is the English label in lowercase with spaces as `-` (for example `ice-cream.webp`).
- Get the list of needed slugs with `pnpm --filter @dreamylearn/content art-needs`.
- Size: 512 × 512 px, 40 KB or less.
- Original art only, following the brand-art skill rules. No copied or third-party art.

Then run `pnpm --filter @dreamylearn/content apply-art`. It sets `image` on each matching item in `seed/<lessonId>/lesson.json` and copies the picture into that lesson's folder. Items without a picture keep their emoji, so art can arrive in parts. Running it again is safe, and it also copies over any picture you replaced in `art/`.
