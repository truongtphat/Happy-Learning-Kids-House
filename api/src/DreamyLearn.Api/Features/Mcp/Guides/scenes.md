# Scenes: calm scenery around a lesson

A scene is the place where a lesson plays: a background, a few friends, what our capybara Nunu wears, and how everybody celebrates a right answer. The question always lies on a plain card over the scene.

## Calm comes first
- The scene must never draw attention away from the question. While the child thinks, nothing moves.
- Muted colors, soft light, no patterns. No people, text or known characters.
- The middle of the background is pale and empty. The lowest fifth is flat ground: Nunu and the friends stand on it.
- The background must also work cut to an upright phone, where only its middle part is seen.
- Two or three friends are usually enough. A friend belongs to the place: a crab at the sea, not in space.

## What you can choose
| Field | Values |
|---|---|
| `outfit.head` | {{scene.head}} |
| `outfit.scarf` | {{scene.scarf}} |
| `outfit.backpack` | {{scene.backpack}} |
| `move` of a friend | {{scene.moves}} |
| `cheer.kind` | {{scene.cheers}} |

`list_scenes` shows the published scenes and `get_scene` one of them, in the same form that `propose_scene` takes. The best start is a scene you like.

## Places
A place is `{x, bottom, width}` in percent of the play area. `x` is the left edge, `bottom` is the height above the ground, so 0 stands on the ground.

- `x` and `bottom`: {{scene.place}}. `width`: {{scene.width}}. A small animal is about 4 to 10 wide, on phones 11 to 28.
- `place` is for computers, `phonePlace` for tablets and phones. Without `phonePlace` the friend is hidden there.
- At most {{scene.friends}} friends, and at most two of them on phones.
- **Computers:** the card covers about the right two thirds, and Nunu stands in the left third. Free places are left of Nunu (`x` 1 to 3) and between Nunu and the card (`x` 27 to 29), at any height for friends that fly or swim. Anything further right is hidden behind the card.
- **Tablets and phones:** the card is above, Nunu stands at the lower left. Friends stand to the right of Nunu: `x` 45 to 75, `bottom` 3 to 11.
- `turn` is -180 to 180 degrees, `flip` mirrors. Let friends look towards the middle.

## Size
All pictures of a scene together have at most {{scene.kilobytes}} KB, because every child downloads them. A background has at most {{picture.background}}, a friend {{picture.friend}}. A name has at most {{scene.nameLength}} characters in each language.

Pictures come from `find_pictures`, or from an upload with `use` Background or Friend. See the guide `art` for the style.

## Example
```json
{
  "schemaVersion": 1,
  "background": "quiet-pond.webp",
  "outfit": { "head": "straw-hat", "scarf": "mustard", "backpack": "green" },
  "friends": [
    { "id": "frog", "image": "frog.webp", "place": { "x": 29, "bottom": 5, "width": 8 }, "phonePlace": { "x": 66, "bottom": 3, "width": 20 }, "move": "hop" },
    { "id": "duck", "image": "duck.webp", "place": { "x": 2, "bottom": 12, "width": 8 }, "move": "swim", "flip": true }
  ],
  "cheer": { "kind": "leaves" }
}
```

## What we cannot check for you
We check the choices, numbers and file sizes, not how it looks. Whether the card hides a friend is seen only in the editor of the Studio. Tell the person to look there at computer, tablet and phone before accepting.
