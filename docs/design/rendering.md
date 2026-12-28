# Rendering loop

How the room decides when to redraw. Started 24 December 2026, after players
reported iPhones heating up and draining the battery. Phone budgets and the
choices about what to draw (fewer surfaces, planes, still splashes) stay in
`style.md`, section 5.1.

## One clock: the ticker

Everything in the room that redraws by script subscribes to one clock,
`game/scene/ticker.ts`, instead of running its own `requestAnimationFrame` or
timer loop. The pattern is the _Update Method_ of _Game Programming Patterns_
with a dirty flag: a subscriber is a function `(frame) => boolean` that does one
step of work and says whether it still has work to do.

```ts
const leave = subscribe(({ now, dt }) => {
  // one step of work
  return stillMoving;
});
// later
leave();
```

The ticker:

- **runs only while someone is subscribed**, and **sleeps** once every subscriber
  returns `false`. A still room asks the browser for no frames at all. `wake()`
  starts it again. `false` means «at rest», not «nothing new in this step»: see
  «At rest, or between two frames» below;
- **pauses** while a window covers the room (puzzle, map, notebook, book, duel)
  or the tab is hidden. The same decision pauses the room's CSS animations: the
  ticker puts `scene-paused` on the root element and `scene.css` stops every
  animation of `#room-stage`, its own `::before` and `::after` included (the
  Hammam's veil escaped until 28 December 2026). The list of windows lives only in `ticker.ts`.
  The watch looks at the `open` attribute on the whole page, and at class
  changes only on each book (it leaves by `is-leaving`): class changes of
  toasts, feedback and the HUD never reach it;
- **steps once per screen refresh**, with no cap except on iPhone and iPad (see
  below; decided 28 December 2026). It
  used to step at most 30 times a second (15 on touch screens until
  26 December), and the water looked held back. The price is more work while a
  room moves (see «Measured»); the pause and the sleep still cost nothing;
- passes `dt` in seconds, capped at 0.25 s, and 0 on the first step after a
  pause or a sleep: the world moves on, it does not jump.

`startTicker()` runs once from `mountScene`, so CSS animations pause even in
rooms with no WebGL surface.

### Subscribers today

| Subscriber          | Where                           | Busy while                                      |
| ------------------- | ------------------------------- | ----------------------------------------------- |
| Each WebGL effect   | `game/scene/effects/surface.ts` | a visible surface got a new frame or is moving  |
| Time Chamber defrag | `game/rooms/time.ts`            | the room is not complete (it sleeps once it is) |

Not on the ticker, on purpose: short tweens that run inside a window above the
paused room (the duel arena, the tangent slider, audio fades). They end by
themselves and the room is not drawing meanwhile.

## Subscribe only what is on screen

A WebGL effect watches its canvases with an `IntersectionObserver` and is
subscribed only while at least one is on screen; it leaves the ticker when the
last one goes off screen. A `MutationObserver` on the scene picks up canvases
added later. Inside a step the effect still skips frames equal to the one on the
canvas (`key`), copies twin surfaces and replays recorded loops (60 frames a
second): when nothing changed and nothing is moving it returns `false`, and the
ticker sleeps.

### At rest, or between two frames

Steam changes 15 times a second on purpose, to look drawn by hand, so most
ticker steps find the same `key` as before. That is not a room at rest. An effect
that follows the time says so with `moving`, and stays awake between two of its
frames. Until 28 December 2026 it did not: in the rooms whose surfaces all
changed 15 times a second (Court, Kitchen, Bazaar, Hammam) the ticker fell asleep
a few frames after the lights and the shaders froze, on every screen. The
Fountains escaped because their waterfalls changed at every step.
`tests/e2e/performance.spec.ts` now checks that each of these rooms keeps moving.

A still surface changes only when the room does: a mechanism lights up
(`is-on` on a `.layer`), the room is complete, the Time Chamber moves to another
phase. A `MutationObserver` on `#room-stage` wakes the ticker for exactly those
changes. It ignores class changes deeper in the scene, which a room's own script
animation may make many times a second.

## Measured

Chromium with the Mac GPU, phone viewport 390 × 844 at density 3, 5 seconds per
case. Frames asked for by the page per second, and main-thread task time:

| Room         | State       | Frames/s before → after | Main thread ms/s before → after |
| ------------ | ----------- | ----------------------: | ------------------------------: |
| Fountains    | off         |                  15 → 0 |                          51 → 3 |
| Fountains    | on          |                 15 → 15 |                         73 → 73 |
| Fountains    | puzzle open |                  14 → 0 |                          30 → 9 |
| Court        | off         |                  15 → 0 |                          22 → 2 |
| Court        | on          |                 15 → 15 |                         42 → 38 |
| Time Chamber | off         |                 15 → 15 |                       274 → 261 |
| Hammam       | on          |                 15 → 15 |                         60 → 59 |

Rooms that are moving cost about the same: the gain is in rooms that are still
and under windows, where the page used to keep asking for frames.

The Time Chamber was heavy for another reason: its defrag floor (333 SVG
polygons) changed colour with a 0.25 s `fill` transition, and a colour cannot
run on the compositor, so the whole background layer was repainted at every
frame. Colours now snap, as in the real defrag: the empty room went from 553 to
366 ms/s of CPU, and its main thread from 255 to 108 ms/s.

### iPhone and iPad

The reports of hot phones came from iPhones, and the heat cannot be measured
without one. So there (`isAppleTouch` in `game/scene/device.ts`) the ticker still
steps at most 30 times a second and pools change 15 times a second, as before
28 December 2026. Android is not capped: the held-back Fountains were seen there,
in Firefox. Remove the cap once a real iPhone has been measured without it.

### Without the cap (28 December 2026)

Same phone viewport and Mac GPU at 60 Hz, 2 seconds per case, room on. «Before»
is the 30-step ticker with the bug above.

| Room      | Frames drawn/s before → after | Main thread ms/s before → after |
| --------- | ----------------------------: | ------------------------------: |
| Fountains |                       30 → 61 |                        94 → 105 |
| Court     |                        0 → 60 |                          6 → 76 |
| Hammam    |                        0 → 60 |                         6 → 103 |
| Kitchen   |           0 → 16 (steam only) |                        20 → 150 |
| Bazaar    |           0 → 15 (steam only) |                         8 → 127 |

GPU work grows with the frames: battery and heat on a real iPhone are still to be
measured.

## Next steps

Decided on 24 December 2026, in this order:

1. **Done:** the ticker and on-screen subscriptions (this page).
2. **Later, if the iPhone still heats up:** one WebGL canvas for every surface,
   drawn with `viewport` and `scissor` over placeholders in the scene (the
   _Multiple Canvases, Multiple Scenes_ pattern of the three.js manual). It
   removes the copy per canvas and the `<foreignObject>`, but it needs every
   surface to clip itself to what is in front of it: a refactor of the whole
   drawing, not of the loop.

## References

- Robert Nystrom, _Game Programming Patterns_:
  [Game Loop](https://gameprogrammingpatterns.com/game-loop.html) and
  [Update Method](https://gameprogrammingpatterns.com/update-method.html).
- [Motion, `frame`](https://motion.dev/docs/frame): one loop with read, update
  and render phases.
- [three.js manual, Multiple Canvases Multiple Scenes](https://threejs.org/manual/en/multiple-scenes.html).
- [web.dev, Stick to compositor-only properties and manage layer count](https://web.dev/articles/stick-to-compositor-only-properties-and-manage-layer-count).
- [MDN, `Document.getAnimations()`](https://developer.mozilla.org/docs/Web/API/Document/getAnimations).
