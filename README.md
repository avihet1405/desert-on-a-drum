# The Desert on a Drum

You are eight millimetres tall, on the skin of an old drum covered in sand. Hum, and the sand moves.

**Play:** https://avihet1405.github.io/desert-on-a-drum/ (desktop, phone, or a WebXR headset; nothing to install)

Seven things fell into this drum over the years. Each one still sounds a quiet note. Walk up to it, hum the same note, and the sand runs away from it. Each thing gives back one part of a song.

## How to play

| | Move | Look | Hum |
|---|---|---|---|
| Computer | W A S D or arrows | drag | hold the line, keys 1 to 8, or your voice |
| Phone | drag on the left | drag on the right | hold the line, or your voice |
| Headset | left stick | your head, right stick turns | hold the trigger; hand height is the pitch |

With "Use my own voice" the page listens for your pitch only. Nothing is recorded, stored or sent.

## What is real

- The skin is an ideal circular membrane. Its first 19 modes come from the zeros of Bessel functions, and it is driven at the exact spot where you stand. So the figure depends on the note *and* on where you are.
- The sand is a height map of 28,516 cells. Grains hop at random, further where the skin shakes more, and drift towards calmer ground. Piles steeper than their natural slope slide. Volume is conserved.
- The eight notes on the line are the drum's own: the frequencies of its first modes for a lowest note of 98 Hz.

What is not: the shaking is slowed down so you can see it, the drum is an ideal one, and when you hit a buried thing's note the thing joins in and helps shake the skin.

## Made with

Claude (Opus 5.6, in Claude Code) wrote everything here from a brief to make an original XR world: the idea, the physics, the seven models, the painting on the skin, the room, the sounds and the song. There are no downloaded models, sounds or pictures. Rendering uses [three.js](https://threejs.org) (MIT). The headset mode was tested in Meta's emulator ([IWER](https://github.com/meta-quest/immersive-web-emulation-runtime)), not on a physical headset.

## Build and test

```
npm install
node build.mjs          # writes docs/
node test/phys.mjs      # skin against published Bessel zeros, sand conservation
node test/play.mjs      # every buried thing can be uncovered by its note
node test/pitch.mjs     # voice pitch detector
```

MIT licence.
