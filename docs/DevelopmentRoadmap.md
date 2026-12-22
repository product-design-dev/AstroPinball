# Development roadmap

Status at handoff: concept and overhead layout available. Local repo contents and runtime unverified. No milestones assumed complete.

## 1. Playable physics prototype

Build a single working table using simple shaded shapes and the reference colors. Include launch, flippers, rails, drain, three bumpers, planet, tube entry and return, scoring and restart. A debug key should reveal collision boundaries and sensor locations.

- [ ] Test a weak launch and a full launch. The ball returns to the plunger or enters play without getting stuck.
- [ ] Verify independent flippers, simultaneous holds, release on blur and no duplicate loops after restart.
- [ ] Confirm each intended shot can be hit by a player. Tune geometry where needed and record changes.
- [ ] Verify repeated hits, unlit tube, 2× jackpot, reset and three drains. Automate pure scoring cases.
- [ ] Check high-speed wall impacts, blocked return exits, resize and pause during transit.
- [ ] Record browser, controls, tests, build result and remaining issues.

## 2. Visual proof

Replace one bumper, the Moon entrance and a section of tube with finished assets. Compare a close-up and play camera against ConceptArt.png. Check ball visibility and frame timing on the M1 before expanding.

## 3. Complete the world

Build remaining Blender assets, expressive reactions, hit sounds, restrained camera movement and accessible HUD. Test keyboard and touch, muted play and reduced motion. Keep both flippers visible during live play.

## 4. Balance and release

Track typical ball duration, unreachable lanes and unintended drains. Tune difficulty. Explore multiball only after reliable single-ball play. Check standalone production build and embedding separately.

## Session log

Append dated notes with changes, verification, unresolved issues and next action. First action is to inspect the clone and establish milestone 1.

- Setup 2026-12-21. Vite, React Three Fiber and Rapier installed. Build and guided launch test passed at simulated 30/60/120 fps. Free launch lost speed in the bend, so the test uses a guided path until the left exit. Weak launches, flippers, mission rules and browser playtesting remain open.

- Replaced the launch test after Chrome showed missing meshes. Canvas 2D and custom fixed-step collisions now support a three-ball game. Verified launch, first score, raised left flipper and pause in Chrome. Still need variable launch strength, debug view, device testing, full mission playtesting and 3D art.

- 3D prototype, 2026-12-21. Replaced the temporary Canvas 2D version with a procedural Three.js scene, React Three Fiber camera and Rapier 2D collisions at 240 Hz. Kept custom powered flipper contacts and guided launch/tube paths. Five simulation tests pass. Chrome verified launch, scoring, visible pause, restart and phone-sized touch launch and pause. Inspected screenshots and fixed mobile fog, hidden controls and HUD updates. Production build passes with a 1.62 MB gzip JS chunk warning. Still open are launch strength, debug overlay, shot balancing, full jackpot playthrough, real-device performance, sound and final character assets.

- Added variable pull, moving plunger, spring recoil, weak drag retry, camera adjustment and synthesized Web Audio. Seven simulation tests and production build pass. Chrome verified half drag, full pull, audio signal, mute control, scoring and touch launch. Mix quality and physical device input remain unverified. Launch follows a guided track.

- Camera and art pass. Added a close flipper view, plunger framing, higher ball tracking and anticipation on the descent and Moon return. Added printed deck graphics, layered slingshots, new guide rails, launch lights and an animated pilot. Camera tests project the ball and flipper area during a default launch at four aspect ratios. All 11 tests and production build pass. Chrome checks include launch, pause, touch and scoring. Further testing needed for physical phone performance and comfort during sustained high-speed play.

- Reshaped both flippers with tangent sides, narrower tips and flat beveled tops. Kept pivot caps and matched collision taper. Checked raised and resting views in Chrome. All 13 tests and production build passed.

- Added the title screen and corner HUD, extra balls every 5,000 points, animated 1.8-second drain transitions and local personal bests. Verified three drains and replay in Chrome, plus last-ball awards and double jackpots in simulation. The reward interval is a playtest default. Other score milestone animations remain deferred.
