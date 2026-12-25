# Art: pictures, coloring pictures and crayons

Look with `find_pictures` first: a picture that exists fits the others and needs no review.

## Style of pictures
Soft hand-painted watercolor, as in a calm children's book: natural shapes, a thin warm brown outline, muted colors, soft light. One thing in each picture, in the middle, with space around it, on plain white.

- Calm: no neon, no strong contrast, no busy patterns.
- No text, letters, numbers, frames or watermarks in the picture.
- No brands, no known characters, no style of a living artist, no real people.
- Friendly, never scary. Animals look like real animals, not like toys.

A prompt that works, with one thing in place of [subject]:

> Soft hand-painted watercolor children's book illustration of [subject]. Natural proportions, thin warm brown pencil outline, muted earthy colors with soft gradients, visible paper grain, calm. A single subject, centered, with a generous margin, on a plain pure white background. No text, no letters, no watermark, no 3D.

Digits, single letters and signs need no picture; the app draws them.

## Sizes
| `use` | Send | We store |
|---|---|---|
| `Lesson` | one thing on white, square | {{picture.lesson}} |
| `Coloring` | dark lines on white, square | {{picture.coloring}} |
| `Background` | a wide 16:9 picture, at least 1600 pixels | {{picture.background}} |
| `Friend` | one figure on plain white | {{picture.friend}} |

An upload has at most {{picture.uploadMegabytes}} MB and {{picture.side}} pixels on its longer side. We make it smaller and remove hidden data. For `Coloring` and `Friend` the white around it becomes clear, so outlines must be closed.

`source` says truthfully where the picture comes from, `tool` which program or AI drew it. If you cannot draw or upload, give the person the prompt instead, and never invent a file name.

## Coloring pictures
Prompt:

> Coloring book page for a 6-year-old child: [subject]. Clean black outlines on pure white, even thick line, large closed shapes, simple friendly forms, few small details, whole subject inside the picture with a white margin, square format. No shading, no gray, no color, no texture, no text, no letters.

Check before you propose it:
- Lines are thick: at least 8 pixels in a picture of 1400.
- Most shapes are bigger than a fingertip on a phone, and closed, so that color stays inside.
- No gray, no hatching, no big black areas.
- A scene with one friendly main figure, not a pattern.

Themes: {{art.themes}}. A name has at most {{art.nameLength}} characters in each language and says what the picture shows. There is room for {{art.pictures}} pictures in all.

## Crayons
At most {{art.boxes}} boxes with {{art.colors}} colors each, and {{art.sizes}} sizes from {{art.thinnest}} to {{art.thickest}}, the smallest first. `propose_crayons` replaces everything, so start from `list_art_corner` and keep what should stay.

- Give each box one idea: "Soft", "Forest", "Skin colors".
- Colors in a box can be told apart, also by children who see red and green alike: make some lighter and some darker.
- Colors are written like `#d8433b`, with small letters.
