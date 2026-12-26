# The opening screen (entrance.js)

```js
import {makeEntrance} from './raw/entrance.js';
const e = await makeEntrance({THREE, R, low, calm, quality});   // R: the page's WebGLRenderer. calm: reduced motion (a still)
e.resize(w, h);                // the stage, in CSS pixels (landscape). Call it whenever R.setSize is called
e.draw(t, dt);                 // t seconds since the screen opened (the signs strike on at t = 0 to 3). Draws to the canvas
e.levels();                    // {red: 0..1, ts: 0..1}, this frame
const s = e.sound(ctx, ctx.destination);   // from the first touch. s.set(false/true) follows the game's sound setting
e.dispose();                   // before the race: stops the buzz and frees everything it made. R itself is left alone
```

- It sets the renderer's target, clear colour and autoClear while it draws and puts them back.
- The first `draw` compiles the shaders. If the hall is loading at the same time, draw once before starting that.
- `low: true` (or `quality: 'low'`): smaller picture, 2x smoothing, one glow size fewer.
- The menu goes lower left. The signs sit left of centre and the floor under them is dark.
- Needs `DecompressionStream` (iOS 16.4 or later) for `entrance/room.dat`.

## Moving or changing the sign
- Nudge it: `RED.move` / `RED.scale` at the top of entrance.js. The light it throws on the room stays where it was baked.
- Move it properly: edit `entrance/place.js`, then re-bake.
- Change the small words: `SUB` in `assets/entrance/sign.py`, run it, re-bake. "The Kartel" is drawn stroke by stroke in the same file.
- Brightness and colour: `LOOK` at the top of entrance.js. Camera: `CAM`.

## Re-baking
From the worktree root: `heavy /home/claude/clay/v/bin/python assets/entrance/bake.py` (`--fast` for a quick look). It uses
`raw/assets/bmkart/full/kart_near.glb` from the main tree if it is there.

A bare page for looking at it: serve the worktree root, open `assets/entrance/test.html` (`?calm`, `?low`).
