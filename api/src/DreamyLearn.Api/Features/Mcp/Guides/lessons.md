# Lessons: format, examples and common mistakes

## A good lesson
- **One goal**, which you can say in one short sentence: "Count up to 5".
- **3 to 6 activities**, 5 minutes at most.
- **Easy to hard.** The first question can hardly go wrong. Later ones have more choices or bigger numbers.
- **At most four kinds of activity**, so that children do not learn a new way of answering with every question.
- **Short questions:** at most 12 English words, one thing asked.
- **A hint** in at least two activities. It says how to find the answer and never gives it.
- **Kind feedback:** `correct` praises, `retry` invites. Never "wrong", "bad" or "fail".
- Wrong choices are believable, never silly or scary. The right one is not always in the same place.

**One language for each question.** A lesson that teaches English asks in English; its questions, choices and hints never contain Vietnamese words, and the other way round. Never ask for a translation. The other language field is still required, because reviewers and adults read it.

## Fields of a lesson
Leave out `lessonId`, `island`, `level` and `contentLanguage`: the level you choose decides them.

| Field | Value |
|---|---|
| `schemaVersion` | 1 |
| `objective` | the goal, in both languages |
| `estimatedMinutes` | {{lesson.minutes}}; use 3 to 5 |
| `curriculum` | list of `{framework, code}` with optional `subject`, `grade` and `level`, from `list_curriculum`; frameworks: {{lesson.frameworks}} |
| `activities` | the questions |
| `rewards` | `{"stars": 3, "xp": 20}` |

## Fields of every activity
- `id`: a short name that is used once in the lesson, such as `a1`
- `type`: {{lesson.types}}
- `prompt`: the question, in both languages
- `feedback`: `correct` and `retry`, each in both languages
- `hint`: optional, shown after the second wrong try
- `thinkingPose`: optional, what our capybara Nunu does meanwhile: {{lesson.poses}}

An **item** is a choice, a thing to drag or to count. It has a `label`: plain text for what is taught ("B", "7"), or `{en, vi}`. It can also have a `symbol` (one emoji, at most {{lesson.symbolLength}} characters) or an `image` (a file name from `find_pictures`). `"hideLabel": true` shows only the picture; the label is still read to children who cannot see it.

## The kinds of activity
| Type | Use it to | Own fields |
|---|---|---|
| `tap-choice` | meet something new | `choices`: {{lesson.choices}}, exactly one with `"correct": true` |
| `listen-and-pick` | recognise a sound or word | `choices` as above; `targetAudio`: always `{}`, the recording is made later; `targetCaption`: what is said, in both languages |
| `multi-choice` | know a whole kind of thing | `choices`: {{lesson.manyChoices}}, at least two correct and one not |
| `count-objects` | count | `object`: an item; `count`: {{lesson.count}}; `choices`: {{lesson.choices}} different numbers with the right one |
| `drag-match` | connect word and picture, sum and result | `pairs`: {{lesson.pairs}} of `{id, item, target}` |
| `sequence` | order numbers, words or a story | `items`: {{lesson.sequence}}, written in the right order |
| `sort-groups` | tell kinds apart | `groups`: {{lesson.groups}} of `{id, label}`; `items`: {{lesson.groupItems}}, each with the `group` it belongs to |
| `fill-blank` | put a word, letter or number in its place | `input`: `words`, `letters` or `number`; `text` with `{b1}`; `blanks`: {{lesson.blanks}} of `{id, answer}`; `extra`: wrong tiles, {{lesson.tiles}} tiles in all. With `number`: one blank, 0 to 999, no `extra` |
| `short-answer` | write one word, or talk about oneself | `accepted`: {{lesson.accepted}} right answers in each language, at most {{lesson.answerLength}} letters; or `sample`: an example of own words, at most {{lesson.sampleLength}} letters |

Typing is the hardest way to answer: use `short-answer` once at most, as the last or second last activity, for a word the lesson has practised. A lesson of own words only is not possible.

## A complete lesson
```json
{
  "schemaVersion": 1,
  "objective": { "en": "Count up to 5", "vi": "Đếm đến 5" },
  "estimatedMinutes": 4,
  "curriculum": [{ "framework": "vn-gdpt-2018", "subject": "math", "grade": 1, "code": "GDPT-M1-NUM-COUNT-10" }],
  "activities": [
    {
      "id": "a1", "type": "count-objects",
      "prompt": { "en": "How many apples?", "vi": "Có mấy quả táo?" },
      "object": { "label": { "en": "apple", "vi": "quả táo" }, "symbol": "🍎" },
      "count": 2, "choices": [1, 2, 3],
      "feedback": { "correct": { "en": "Great job!", "vi": "Giỏi lắm!" }, "retry": { "en": "Let's try again!", "vi": "Mình thử lại nhé!" } }
    },
    {
      "id": "a2", "type": "count-objects",
      "prompt": { "en": "How many fish?", "vi": "Có mấy con cá?" },
      "hint": { "en": "Point at each one and count.", "vi": "Con chỉ từng con rồi đếm nhé." },
      "object": { "label": { "en": "fish", "vi": "con cá" }, "symbol": "🐟" },
      "count": 5, "choices": [5, 3, 4, 6],
      "feedback": { "correct": { "en": "You did it!", "vi": "Con làm được rồi!" }, "retry": { "en": "Take your time and try again.", "vi": "Cứ từ từ, con thử lại nhé." } }
    },
    {
      "id": "a3", "type": "sequence",
      "prompt": { "en": "Put the numbers in order", "vi": "Xếp các số theo thứ tự" },
      "hint": { "en": "Which number do you say first?", "vi": "Khi đếm, con nói số nào trước?" },
      "items": [{ "id": "i1", "label": "2" }, { "id": "i2", "label": "3" }, { "id": "i3", "label": "4" }, { "id": "i4", "label": "5" }],
      "feedback": { "correct": { "en": "Well done!", "vi": "Con làm tốt lắm!" }, "retry": { "en": "Almost! Look once more.", "vi": "Gần đúng rồi! Con nhìn lại nhé." } }
    }
  ],
  "rewards": { "stars": 3, "xp": 20 }
}
```

## One example of each other kind
```json
{"id":"b1","type":"tap-choice","prompt":{"en":"Which one is the letter C?","vi":"Đâu là chữ C?"},"hint":{"en":"C is like a circle with a gap.","vi":"Chữ C giống hình tròn bị hở."},"choices":[{"id":"c1","label":"O"},{"id":"c2","label":"C","correct":true},{"id":"c3","label":"G"}],"feedback":{"correct":{"en":"Great job!","vi":"Giỏi lắm!"},"retry":{"en":"Let's try again!","vi":"Mình thử lại nhé!"}}}
```
```json
{"id":"b2","type":"listen-and-pick","prompt":{"en":"Tap the letter you hear","vi":"Chạm vào chữ con nghe thấy"},"targetAudio":{},"targetCaption":{"en":"B","vi":"B"},"choices":[{"id":"c1","label":"D"},{"id":"c2","label":"E"},{"id":"c3","label":"B","correct":true}],"feedback":{"correct":{"en":"Great job!","vi":"Giỏi lắm!"},"retry":{"en":"Let's try again!","vi":"Mình thử lại nhé!"}}}
```
```json
{"id":"b3","type":"multi-choice","prompt":{"en":"Tap all numbers bigger than 5.","vi":"Chạm vào các số lớn hơn 5."},"choices":[{"id":"c1","label":"3"},{"id":"c2","label":"6","correct":true},{"id":"c3","label":"8","correct":true},{"id":"c4","label":"4"}],"feedback":{"correct":{"en":"You did it!","vi":"Con làm được rồi!"},"retry":{"en":"Take your time and try again.","vi":"Cứ từ từ, con thử lại nhé."}}}
```
```json
{"id":"b4","type":"drag-match","prompt":{"en":"Match the big and small letters","vi":"Nối chữ hoa với chữ thường"},"pairs":[{"id":"p1","item":{"label":"A"},"target":{"label":"a"}},{"id":"p2","item":{"label":"B"},"target":{"label":"b"}}],"feedback":{"correct":{"en":"Great job!","vi":"Giỏi lắm!"},"retry":{"en":"Let's try again!","vi":"Mình thử lại nhé!"}}}
```
```json
{"id":"b5","type":"sort-groups","prompt":{"en":"Put each number in its group.","vi":"Xếp mỗi số vào đúng nhóm."},"groups":[{"id":"g1","label":{"en":"Less than 50","vi":"Bé hơn 50"}},{"id":"g2","label":{"en":"More than 50","vi":"Lớn hơn 50"}}],"items":[{"id":"i1","label":"71","group":"g2"},{"id":"i2","label":"23","group":"g1"},{"id":"i3","label":"48","group":"g1"}],"feedback":{"correct":{"en":"Well done!","vi":"Con làm tốt lắm!"},"retry":{"en":"Almost! Look once more.","vi":"Gần đúng rồi! Con nhìn lại nhé."}}}
```
```json
{"id":"b6","type":"fill-blank","prompt":{"en":"Which number is missing?","vi":"Còn thiếu số nào?"},"hint":{"en":"Count up from 7 to 10.","vi":"Con đếm tiếp từ 7 đến 10."},"input":"number","text":"7 + {b1} = 10","blanks":[{"id":"b1","answer":"3"}],"feedback":{"correct":{"en":"You did it!","vi":"Con làm được rồi!"},"retry":{"en":"Take your time and try again.","vi":"Cứ từ từ, con thử lại nhé."}}}
```
```json
{"id":"b7","type":"short-answer","prompt":{"en":"What do you like to eat?","vi":"Con thích ăn gì?"},"sample":{"en":"I like to eat bananas.","vi":"Con thích ăn chuối."},"feedback":{"correct":{"en":"Well done!","vi":"Con làm tốt lắm!"},"retry":{"en":"Let's try again!","vi":"Mình thử lại nhé!"}}}
```

## Common mistakes
- A sum with a wrong result marked as correct. We calculate sums and refuse this.
- Two answers that could both be right.
- A picture that shows the answer of a counting question as a number.
- An emoji that looks different on another device, or stands for the wrong thing. Prefer a picture from `find_pictures`.
- A made-up file name. Only names from `find_pictures` or your upload work.
- The other language left empty, or translated word by word.
