---
category: delivery
title: "M2-15 Seed packs: 3 Language + 3 Math lessons, EN/VI"
status: in-progress
updated: 2026-12-17
related:
  - 08-delivery/roadmap-tasks.md
  - 03-content/lesson-pack-format.md
  - 03-content/curriculum.md
  - 03-content/bilingual-model.md
id: M2-15
milestone: M2
feature: M2-FA
type: build
wave: 3
depends_on: [M2-22]
model: haiku
owns: [content/seed/, content/catalog.json, content/scripts/validate-seed.ts]
---

# M2-15 Seed packs: 3 Language + 3 Math lessons, EN/VI

## Goal
Six short lessons that exercise all five templates, plus the catalog that places them on the map. The validator also checks the **short-lesson rule** (≤ 5 minutes, 3–6 activities) and the pack size budget, and that the catalog and the seed folders agree. The content is given below: copy it exactly (it is data, not a decision for this card). There's no audio or art yet: pictures are emoji `symbol`s and `targetAudio` is `{}`, so the player's text fallback (`targetCaption`) is used.

## Files
| File | Purpose |
|---|---|
| `content/catalog.json` | Islands → levels → lessons |
| `content/seed/<lessonId>/lesson.json` × 6 | The lessons |
| `content/scripts/validate-seed.ts` | Validate lessons + catalog + rules |

Delete `content/seed/.gitkeep` once the folders exist.

## Steps
1. **`content/catalog.json`** (`schemaVersion: 1`), islands in this order. Every lesson is `"version": 1`.
| Island | Status | Level id | Level title (en / vi) | Lessons: id, title (en / vi) |
|---|---|---|---|---|
| `language` | live | `lang-l1` | Letters / Chữ cái | `lang-letters-01` Letters A to E / Chữ A đến E · `lang-letters-02` Letters F to J / Chữ F đến J |
| | | `lang-l2` | First words / Từ đầu tiên | `lang-words-01` Animals / Con vật |
| `math` | live | `math-l1` | Counting / Đếm | `math-count-01` Count to 5 / Đếm đến 5 · `math-count-02` Count to 10 / Đếm đến 10 |
| | | `math-l2` | Adding / Phép cộng | `math-add-01` Add within 5 / Cộng trong phạm vi 5 |
| `science`, `logic`, `stories` | coming_soon | – | – | `"levels": []` |

2. **Each `lesson.json`**: `schemaVersion: 1`, `lessonId` = folder name, `rewards: { "stars": 3, "xp": 20 }`, and in **every** activity `"feedback": { "correct": { "en": "Great job!", "vi": "Giỏi lắm!" }, "retry": { "en": "Let's try again!", "vi": "Mình thử lại nhé!" } }`. Activity ids are `a1`, `a2`, … in order. Choice ids `c1`, `c2`, … in the listed order; sequence item ids `i1`, … in the listed (correct) order; pair ids `p1`, …. A `*` marks the correct choice (`"correct": true`). "pic" items use `"symbol"` + `"hideLabel": true`; a plain label like `A` is a string; `en / vi` labels are `{ "en": …, "vi": … }`.

**`lang-letters-01`**: island `language`, level 1, `estimatedMinutes` 4, objective *Recognize letters A to E / Nhận biết chữ A đến E*, curriculum `[{ "framework": "cambridge-yle", "level": "pre-a1-starters", "code": "alphabet" }]`
| id | type | prompt (en / vi) | content |
|---|---|---|---|
| a1 | tap-choice | Which one is the letter A? / Đâu là chữ A? | choices `A*` `B` `C` `D`; hint *A looks like a little tent. / Chữ A trông như một cái lều nhỏ.* |
| a2 | listen-and-pick | Tap the letter you hear / Chạm vào chữ con nghe thấy | `targetAudio: {}`, `targetCaption: { en: "B", vi: "B" }`; choices `B*` `D` `E` |
| a3 | tap-choice | Which one is the letter C? / Đâu là chữ C? | choices `O` `C*` `G`; hint *C is like a circle with a gap. / Chữ C giống hình tròn bị hở.* |
| a4 | sequence | Put the letters in order / Xếp các chữ theo thứ tự | items `A` `B` `C` `D` |
| a5 | drag-match | Match the big and small letters / Nối chữ hoa với chữ thường | pairs `A`→`a`, `B`→`b`, `E`→`e` (item → target, plain labels) |

**`lang-letters-02`**: as above with objective *Recognize letters F to J / Nhận biết chữ F đến J*, `estimatedMinutes` 4
| id | type | prompt (en / vi) | content |
|---|---|---|---|
| a1 | tap-choice | Which one is the letter F? / Đâu là chữ F? | `E` `F*` `P` |
| a2 | listen-and-pick | Tap the letter you hear / Chạm vào chữ con nghe thấy | caption `G` (both languages); choices `G*` `C` `J` |
| a3 | tap-choice | Which one is the letter H? / Đâu là chữ H? | `H*` `N` `K` |
| a4 | sequence | Put the letters in order / Xếp các chữ theo thứ tự | `F` `G` `H` `I` `J` |
| a5 | drag-match | Match the big and small letters / Nối chữ hoa với chữ thường | `F`→`f`, `H`→`h`, `J`→`j` |

**`lang-words-01`**: island `language`, level 2, `estimatedMinutes` 4, objective *Know some animal words / Biết một số từ chỉ con vật*, curriculum `[{ "framework": "cambridge-yle", "level": "pre-a1-starters", "code": "animals" }]`
| id | type | prompt (en / vi) | content |
|---|---|---|---|
| a1 | tap-choice | Which one is the cat? / Đâu là con mèo (cat)? | pic `cat` 🐱 `*`, pic `dog` 🐶, pic `fish` 🐟 |
| a2 | listen-and-pick | Tap the animal you hear / Chạm vào con vật con nghe thấy | caption `dog` (both languages); pic `dog` 🐶 `*`, pic `cat` 🐱, pic `bird` 🐦 |
| a3 | drag-match | Match the word to the picture / Nối từ với hình | items `cat`, `dog`, `fish` → targets pic `cat` 🐱, pic `dog` 🐶, pic `fish` 🐟 |
| a4 | tap-choice | Which animal can fly? / Con vật nào biết bay? | `bird` 🐦 `*`, `fish` 🐟, `dog` 🐶 (labels **shown**: symbol without `hideLabel`); hint *Look for wings. / Tìm con vật có cánh nhé.* |

**`math-count-01`**: island `math`, level 1, `estimatedMinutes` 4, objective *Count up to 5 / Đếm đến 5*, curriculum `[{ "framework": "vn-gdpt-2018", "subject": "math", "grade": 1, "code": "counting-to-10" }]`
| id | type | prompt (en / vi) | content |
|---|---|---|---|
| a1 | count-objects | How many apples? / Có mấy quả táo? | object `{ label: { en: "apple", vi: "quả táo" }, symbol: "🍎" }`, count 3, choices `[2, 3, 4]`; hint *Touch each apple as you count. / Chạm vào từng quả khi đếm nhé.* |
| a2 | count-objects | How many fish? / Có mấy con cá? | object fish / con cá 🐟, count 5, choices `[4, 5, 6]` |
| a3 | tap-choice | Which number is four? / Đâu là số bốn? | `3` `4*` `5` |
| a4 | sequence | Put the numbers in order / Xếp các số theo thứ tự | `1` `2` `3` `4` `5` |
| a5 | drag-match | Match the number to the dots / Nối số với số chấm | `1` → target `{ label: { en: "one dot", vi: "một chấm" }, symbol: "●", hideLabel: true }`; `2` → two dots / hai chấm `●●`; `3` → three dots / ba chấm `●●●` |

**`math-count-02`**: island `math`, level 1, `estimatedMinutes` 4, objective *Count up to 10 / Đếm đến 10*, same curriculum as `math-count-01`
| id | type | prompt (en / vi) | content |
|---|---|---|---|
| a1 | count-objects | How many flowers? / Có mấy bông hoa? | flower / bông hoa 🌸, count 7, choices `[6, 7, 8]` |
| a2 | count-objects | How many ladybugs? / Có mấy con bọ rùa? | ladybug / con bọ rùa 🐞, count 10, choices `[8, 9, 10]` |
| a3 | tap-choice | Which number is bigger? / Số nào lớn hơn? | `6` `9*` |
| a4 | sequence | Put the numbers in order / Xếp các số theo thứ tự | `6` `7` `8` `9` `10` |

**`math-add-01`**: island `math`, level 2, `estimatedMinutes` 5, objective *Add numbers up to 5 / Cộng các số trong phạm vi 5*, curriculum `[{ "framework": "vn-gdpt-2018", "subject": "math", "grade": 1, "code": "addition-within-10" }]`
| id | type | prompt (en / vi) | content |
|---|---|---|---|
| a1 | count-objects | 2 apples and 1 more. How many now? / 2 quả táo thêm 1 quả. Bây giờ có mấy quả? | apple / quả táo 🍎, count 3, choices `[2, 3, 4]` |
| a2 | tap-choice | What is 2 + 2? / 2 + 2 bằng mấy? | `3` `4*` `5`; hint *Count 2 fingers, then 2 more. / Đếm 2 ngón tay, rồi thêm 2 ngón nữa.* |
| a3 | tap-choice | What is 1 + 3? / 1 + 3 bằng mấy? | `4*` `2` `5` |
| a4 | drag-match | Match each sum to its answer / Nối phép cộng với kết quả | `1 + 1`→`2`, `2 + 3`→`5`, `1 + 2`→`3` |

3. **`content/scripts/validate-seed.ts`**: keep the per-lesson schema validation and add, collecting all problems before exiting:
   - read `content/catalog.json` and validate it with `validateCatalog`;
   - every catalog lesson has `seed/<lessonId>/lesson.json`, whose `lessonId` matches and whose `island` is the catalog island; every seed folder appears in the catalog (no orphans);
   - short-lesson rule: `estimatedMinutes <= 5` and `3 <= activities.length <= 6`;
   - size budget: the `lesson.json` file is ≤ 800 KB (`statSync(file).size`) (the full pack budget also counts media, M4);
   - success line: `OK: <n> lessons valid, catalog valid`. Any problem → print each with a `✗` and `process.exit(1)`.

## Tests to write
None as files: the validator is the test, and the gate runs it. The orchestrator also checks it fails on a broken copy (gate M2-TA).

## Static checks (all must pass)
- `pnpm --filter @dreamylearn/content validate` → `OK: 6 lessons valid, catalog valid`
- `pnpm --filter @dreamylearn/content typecheck` → exit 0
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0 (run `pnpm exec prettier --write content` first)

## Out of scope
Building `apps/kids/public/packs` (M2-27), audio and art, the full M5 curriculum. Vietnamese text was written by the orchestrator and needs a native reviewer before release (note it in the report; tracked in the M2 review).

## Report (filled in by the sub-agent)
- **Summary:** Added the six seed lessons (3 Language, 3 Math), `content/catalog.json` placing them on the map, and the validator that checks lessons, catalog, short-lesson rule, size budget and folder/catalog agreement.
- **Files changed:** `content/catalog.json` (new); `content/seed/{lang-letters-01,lang-letters-02,lang-words-01,math-count-01,math-count-02,math-add-01}/lesson.json` (new); `content/scripts/validate-seed.ts` (rewritten); `content/seed/.gitkeep` (deleted); this card.
- **Static checks + results:**
  - `pnpm --filter @dreamylearn/content validate` → `OK: 6 lessons valid, catalog valid` (exit 0)
  - `pnpm --filter @dreamylearn/content typecheck` → exit 0
  - `pnpm lint` → exit 0 (1 existing warning in `apps/kids/src/features/activities/shared/ItemPicture.tsx`, outside `owns`, not touched)
  - `pnpm format:check` → exit 0 (after `pnpm exec prettier --write content`)
- **Deviations from the card:**
  - `math-count-01` a5: the card gives `hideLabel: true` only for the "one dot" target. I set `hideLabel: true` on all three dot targets, since they are pictures.
- **Notes for the next agent:**
  - Vietnamese text was copied from the card as given; it still needs a native reviewer (M2 review).
  - The validator was not run against a broken copy here; that is left to gate M2-TA.
  - Not committed or pushed beyond the worktree branch.
