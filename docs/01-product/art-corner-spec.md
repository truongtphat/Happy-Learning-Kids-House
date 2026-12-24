---
category: product
title: "Art corner: free drawing and coloring"
status: decided
updated: 2026-12-25
related:
  - 08-delivery/m14-plan.md
  - 01-product/learning-record-spec.md
  - 05-policies/child-safety-and-privacy.md
  - 02-brand/color-and-eye-comfort.md
  - 02-brand/ux-ui-guidelines.md
---

# Art corner: free drawing and coloring

**Built in [M14](../08-delivery/m14-plan.md) (2026-12-25), with five first pictures.** The feel was agreed on 2026-12-23 with a prototype, which is no longer needed. Still open: the try on a real tablet, and the final pictures ([M14-01](../08-delivery/tasks/m14/m14-01-coloring-pictures.md)).

## Goal
A quiet place to draw and color as on real paper. It is for creativity and hand control, not for a perfect picture.

## Decided by the user
| Topic | Decision |
|---|---|
| Place | An Art corner of its own on the map, always open to a child whose access is open |
| Freedom | Color goes exactly where the hand goes. No snapping, filling, correcting or stopping at the lines |
| Crayon | Waxy grain that gets fuller when going over it again |
| Drawings | Kept on the device only, not synced |
| Blank page | Yes |
| Colors and sizes | More than 12 colors and 3 sizes, managed in the Studio |
| Zoom | Yes |
| Tracking | Use of the Art corner is recorded for the adult: time and number of drawings ([learning record](learning-record-spec.md)) |

## Screens
| Address | Screen |
|---|---|
| Map | A small art raft in the open water at the top right, label "Art" |
| `/draw` | **Gallery:** "What would you like to color?" with the blank page first, then the pictures; below it "My drawings", newest first |
| `/draw/new/:pictureId`, `/draw/:drawingId` | **Drawing desk:** paper, tools, crayons |

`/art` cannot be used: the app's picture files live there.

## Drawing desk
- **Tools:** back, undo, redo, zoom out, zoom in, eraser, sizes (5 at the start), crayon boxes (3), crayons (12 per box). All at least 56 px.
- **Wide screens:** tools left, paper in the middle, crayons right. **Upright:** paper on top, tools and crayons below. **Phone sideways:** as wide, in narrower columns.
- **Start:** first box, first color, middle size. Choosing a crayon puts the eraser away; pressing the eraser again too.
- Tools always stay visible. No pop-ups while drawing.
- Keyboard: Ctrl+Z and Ctrl+Y; every tool can be reached. Drawing itself needs a finger, pen or mouse.

## How drawing behaves
- The printed lines lie on top and cannot be erased or covered. The eraser removes only color.
- One finger or pen draws. Two fingers put down together zoom (1 to 4 times). A hand that rests later, or beside a pen, does nothing.
- The zoom buttons go to where the child last drew. Going back to the smallest size shows the whole paper.
- Pen pressure changes thickness and strength.
- Saved without a button, two seconds after the last stroke and when leaving. Throwing a drawing away asks once more.
- Each drawing keeps its own copy of the lines, so changing or removing a picture never harms started work.
- No stars, scores, praise for neatness, timers or sharing.

## Time limit and breaks
A drawing has no end, so the limit cannot wait for one as in a lesson.
- **Break reminder:** as everywhere, after the finger is lifted.
- **Daily limit reached, or access ended:** the drawing is saved, and after the finger is lifted a calm card says "Your drawing is safe. Time to put the crayons away." with one button. It leads to the usual evening or waiting screen. Nothing is lost and there is no countdown.
- Checked once a minute and when the Art corner opens.

## What the Studio manages
| Part | Can |
|---|---|
| Pictures | Add a line drawing (white becomes see-through), name it EN and VI, theme, order, try, show, hide, remove |
| Crayon boxes | Up to 6 boxes of up to 12 colors; name EN and VI, change, add, hide, remove, back to the original |
| Crayon sizes | 2 to 6 sizes, 6 to 180 points on the paper |

- New pictures and boxes start hidden. Nothing changes for children until **Publish** is pressed; the page says when there are unpublished changes.
- At least one box with one color stays visible. A shown picture needs both names.
- A changed color never changes a finished drawing.
- Only the admin account may change these.

## Privacy
- A drawing can show a name or a family. It is treated as the child's own data: only on the device, belonging to one child profile, never sent, logged or judged.
- It is deleted with the child's profile on that device, and when the adult signs out. **Signing out would lose drawings for good**, unlike progress, which is on the server. So sign-out and connecting the device to another child first say how many drawings will be deleted.
- The family's data download comes from the server and has no drawings. The parent area says that they are only on this device.
- A drawing does not appear on another device and is lost when the browser's data is cleared.
- Syncing drawings later is a new decision and a question for the lawyer.

## Technical limits
| What | Limit | Why |
|---|---|---|
| First-screen code | No growth beyond the map entry | The rest loads when the Art corner opens. No drawing library |
| Paper | 1400 × 1400 points | Sharp at 2× zoom; about 24 MB of memory for three layers |
| Undo | 40 steps, at most 24 million points together | About 96 MB at worst |
| Response | Under 16 ms of work per movement | 3.2 ms in the prototype on a computer |
| Coloring picture | ≤ 100 KB | The prototype's fish is 68 KB as WebP |
| Drawings | 30 per child | A full page is about 2.4 MB (WebP) or 6 MB (PNG, on iPads) |
| Saving | Only the changed parts of the paper | Saving a whole full page as PNG took almost 7 seconds in a test browser, about 0.5 as WebP |

When 30 drawings are reached, the child chooses one to throw away before starting a new one. Nothing is deleted silently.

## Not included
Coloring inside lessons, stickers and stamps, a fill tool, saving to the photo gallery, printing, sharing, teachers seeing drawings, AI pictures.

## Risks
| Risk | Answer |
|---|---|
| Delay behind the finger on cheap tablets | You try it on a real tablet right after the drawing screen, before the rest is built; a 1000-point paper is the fallback |
| iPads limit memory for pictures | Limits above; tried on an iPad |
| The browser may clear storage by itself | The app asks it to keep the data; explained to parents |
| Coloring replaces learning | It counts toward the daily limit, and the adult sees how much time it takes |
