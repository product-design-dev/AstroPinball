# Technical architecture

## Setup

Inspect package.json and lockfiles before installing. If the clone has no application, scaffold Vite React JavaScript in a temporary sibling folder and merge only needed files. Preserve .git, AGENTS.md, docs and existing files. Use npm package name astro-pinball. Never clear a nonempty repository to answer a scaffold prompt.

Use React for the shell and HUD, Three.js for rendering and @dimforge/rapier2d-compat for physics. Initialize Rapier before creating the world. Add GSAP for animation and Howler for sound only when needed. Keep development commands in the README. Start with npm run dev and verify npm run build after setup.

## Suggested boundaries

| Module under src/game | Responsibility |
|---|---|
| table.js | Shared dimensions, paths, sensors and named landmarks |
| physics.js | World, fixed steps, flippers, contacts and launch |
| rules.js | Pure event-driven scoring, mission progress and ball count |
| render.js | Three.js scene, camera, interpolation and effects |
| input.js | Keyboard and later pointer input |
| session.js | Start, pause, restart, snapshots and teardown |

Use one world coordinate system. In the supplied SVG the outer frame spans approximately x 65–565 and y 160–1020. A starting scale is 500 drawing units per meter. Map (u,v) to physics ((u−65)/500,(v−160)/500) with gravity toward positive y. In Three.js use (x,elevation,y). Keep a debug overlay for alignment. The diagram contains text, dashed trajectories and exaggerated symbols. Trace physical boundaries separately. Draw both geometry and colliders from the resulting data.

## Simulation

- Start at 120 fixed physics steps per second with an accumulator and bounded catch-up. Interpolate for display. Reset elapsed time after pause. Enable continuous collision detection on the ball and test fast flipper contacts.
- Use rotating flipper bodies with limited travel and return force. Tune response, bounce and damping independently. Keep gameplay forces independent of frame rate.
- Separate contact starts from persistent overlap. Only emit a score event on a fresh impact. Give bumper kicks a short retrigger guard.
- Model the tube as a one-way entry sensor followed by a guided 3D curve for the first version. Transfer ownership exactly once. Suspend free-ball collisions during transit. Advance by distance along the curve, hide the ball inside the Moon, then restore collisions at a clear exit with a controlled velocity. Lock out immediate re-entry. Use collision layers and height sampling if free-moving elevated lanes are added.
- Track ball state separately from mission state. Suggested sequence is served → live → tube → return → live. A drain can only consume a live ball. Pause freezes transit as well as physics.
- Keep the game loop outside React state. Publish HUD changes on events. Dispose of the world, audio, scene resources, animation frames and listeners on teardown.

Target smooth 60 fps on the development Mac. Measure before increasing texture budgets or enabling expensive glass effects. Prototype tube highlights with a lightweight transparent shell and edge strips.
