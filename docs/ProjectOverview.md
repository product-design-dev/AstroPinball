# Astro Pinball

A browser pinball game set on a lavender moon. Three tiny alien bumpers light up when hit. Wake the Moon, send a silver ball through its glass tube and get the ball back for another shot. Players should understand that sequence by watching the characters react.

## Scope

- One original table, provisionally called Cosmic Playground. The first mission is Wake Up the Moon.
- Develop on a MacBook Pro M1 with 32 GB RAM. Prioritize responsive desktop play and leave room for touch controls. No Unreal dependency.
- Astro Arcade will handle game discovery separately. Future embedding is possible. Keep the game independently runnable.
- The two supplied designs are a visual target and an untested gameplay sketch. No playable implementation or production models are included in the handoff.

## Design history

Kevin chose the playful, sculpted moon world over an industrial planet factory, a photoreal machine and a flat-faced toy aesthetic. Earlier concepts used railway tracks. The latest version has a clear tube, open sky and cratered foreground. Keep those decisions across future sessions.

## Technical reading

[Merci-Michel’s OUIGO pinball case study](https://mercimichel.medium.com/ouigo-lets-play-case-study-b763f69dd89c) describes p2.js physics, collision groups, heightmaps, Three.js rendering and a common SVG layout for art and physics. Use those engineering ideas as background. Develop original characters, shot layout, rules and assets. Our proposed Rapier and Blender workflow is an independent choice.
