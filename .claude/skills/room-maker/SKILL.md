---
name: room-maker
description: roomMaker. Recreate a room (a game background, a reference picture) as a 3D set for the sketch3d renderer (tools/sketch3d, --room=room.json), with every piece of furniture and every object on it a separate Meshy prop that can be moved, swapped or hidden on its own. Use when the user wants a scene's room built, made to look more like a background, given more objects, or its props split apart.
---

# roomMaker

Meshy has no tool that rebuilds a room. Image-to-3D makes one object, and `meshy_auto_split` cuts a model into
printable parts without its texture. So a room is built here: the shell comes from code in `buildRoom()`
(tools/sketch3d/render.html) and the objects are Meshy props, one Meshy task per object.

## 1. Read the reference

Open the reference (convert a .webp first: `ffmpeg -i ref.webp ref.png`) and write down every object, left to right.
For each one note:

- what it is and roughly how big;
- which wall it is on, or where it stands on the floor;
- what stands on it.

**Split stacked things.** The furniture is made bare: a bed frame with no bedding, a nightstand with nothing on top, a
desk with nothing on it. The mattress, duvet, pillows, lamp, bottle, photo, phone and so on are each a prop of their
own.

**Mind the side.** Our camera looks at the back wall from the room's front. So something on the left of the reference
goes at negative x, and the reference's right wall is our `right` wall. Compare a still with the reference before
rendering clips.

## 2. Decide what gets built and what Meshy makes

Leave these to code, because they cost nothing (fields in room.json; see `buildRoom()`):

- the walls, ceiling and floor planks (`box`);
- the window or glass door with its railing (`window`), and the side windows (`sideWindows`);
- the curtains (`curtains`), picture frames (`frames`) and rug (`rug`);
- anything that is really a box: a mattress block, a book, a phone, a monitor (`boxes`).

Meshy makes everything with curves or folds: furniture with turned legs or carved edges, bedding, pillows, lamps,
bottles, chairs, bags, plants. Reuse one mesh where the room has two of the same thing (pillows, curtain panels).

## 3. Prompts

Write one object per prompt, alone. Then:

- end every prompt with "Realistic proportions, standalone object, nothing on it or around it.";
- for furniture, say "bare": "no bedding", "no lamp", "empty top";
- describe the shape only. The renderer paints colours itself (`color` and `paint`), so no textures are needed.

## 4. Pick models, cost it, ask

Use `meshy_text_to_3d` (mesh only, no refine):

| What | Model | Credits |
|---|---|---|
| Large or important furniture (bed frame, dresser, wardrobe, desk, chair) | `meshy-6` | 20 |
| Small things and soft things (pillow, duvet, lamp, bottle, frame, bag, boxes) | `smart-topology` + `meshy-t2` | 5 |

Run `meshy_check_balance`. Then show the user the list (object, model, credits) with the total, and wait for a yes.
Spend nothing before it. Send all the approved tasks at once, then wait with `meshy_get_task_status`. If a call times
out, check `meshy_list_tasks` before sending it again (Meshy's Rule 2).

Download each GLB into the room folder (e.g. `output/<scene>/room/<id>.glb`). Look at each one before placing it:
`node tools/sketch3d/render.js <id>.glb <scratch>/look-<id> --az=0,360 --dur=3`. Redo only one that is wrong, after
asking again.

## 5. Place the props

Each prop in `room.json` `props`:

```json
{ "id": "lamp", "glb": "table-lamp.glb", "h": 0.45, "on": "nightstand", "at": [-1.75, -1.05], "rot": 0,
  "color": "#f6e2b2", "paint": [{ "y": [0, 0.55], "c": "#3a2a22" }] }
```

- `id`: the name others use to stand on it. It defaults to the GLB's name, so give it one when a GLB is used twice.
- `h`, `len` or `w`: its height, depth or width in metres, after `rot`. `stretch: [x, y, z]` changes the proportions
  on top of that.
- `at`: [x, z] of its centre. Use `on: "<id>"` to stand it on an earlier prop's top; `y` lifts it further.
- `color` and `paint`: the colour, then colours for parts of it (x/y/z ranges 0..1 across its box, the last match
  winning).
- `keep: { x, y, z }` uses only part of the model (ranges 0..1 across its turned box): one panel of a pair of
  curtains, say. `at` is then where that part stands. A negative `stretch` x mirrors it, for the other side.
- `tilt: [x, z]` degrees turns the model over before `rot`. Meshy often makes soft things standing up: lay a pillow
  flat with `[90, 0]`, and flatten it further with `stretch` on its thin axis (z before the tilt).
- `shadow: false` for a prop with a light inside it (a lampshade), or it shades the whole room.
- `hide: true` leaves it out without deleting it.

The room's lights (`lamp`, `lights`, `moon`) cast shadows, the figure's included; `--shadows=0` turns them off. A
picture frame takes `image`: a picture file next to room.json, cropped to the frame's shape (`ffmpeg ... crop`). Use a
2D image from the game's own art (game/assets/backgrounds) rather than generating one.

`--cel` gives the anime cel look: the lit colours cut into flat tones (`--celBands=4`) with clean outlines a darker
shade of the colour, and no pencil hatching. It is made in the post shader, so the room needs no other materials.

**Moving furniture the figure sits on.** The figure and every camera key are fixed around the origin, so move the
room around the bed instead: the walls, and everything standing against them, by the same amount. Then check that
every keyed camera is still inside the walls (`x = sin(az)·dist`, `z = cos(az)·dist`). A camera outside shows only
a wall.

Props are placed in order, so list the furniture before what stands on it. Meshy often gives more than it was asked
for, for example a pair of curtains when the prompt asked for one panel. Use `keep`, not a new task.

The bed: a bare frame, a mattress box in `boxes` (its top where the figure's thighs are, from `--probe`) and the duvet
just above it. If the duvet stands much higher, the figure's legs sink into it. The figure's spots come from
`--probe=<frame>`. The bed must be where the figure sits.

## 6. Check against the reference

1. Render a still from the scene's main camera and put it beside the reference (`ffmpeg ... hstack`). Use
   `--dur=0.05` for one frame and `--cam=az,dist,h,look` for other angles; a camera outside the room's walls shows
   only a wall.
2. Look for anything missing, on the wrong side or the wrong size, and fix room.json, not the prompts.
3. Check the darkest mood too (the `mood` key): the chalk-on-night look has to stay readable.
4. Only then re-render the clips (the scene's clips script), with the same names so the game picks them up.

Keep the old room.json as room-vN.json before rewriting it.
