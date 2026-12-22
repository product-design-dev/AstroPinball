# Astro Pinball · Wake Up the Moon

Use Node 22 and npm. After cloning, run `npm ci`, then `npm run dev` and open the printed URL in a WebGL 2 browser.

Hold Space or the Launch button to compress the spring and release to shoot. Drag down on the table for direct control. A tap serves at 35% power. A drag below 17% rolls back for a retry. M toggles sound. A/D or the arrow keys flip. P pauses and R restarts. On touchscreens, use the buttons or tap either half of the table. Light three alien bumpers and shoot up the pink tube. Hit the planet for a double jackpot.

## Implementation

- React Three Fiber renders the procedural Three.js world in src/game/world.js. The camera in src/game/camera.js opens behind the flippers, moves toward the plunger during a pull and tracks the ball with a higher viewing angle over the alien bumpers. Portrait screens use a wider view to keep both rails visible.
- src/game/physics.js uses Rapier 2D at 240 Hz for live play with continuous collision detection. Powered flippers use custom capsule contacts. The variable-speed launch and glass tube use guided paths.
- Web Audio synthesizes spring ticks, mechanical impacts, rolling noise and scoring cues after the first gesture. The HTML overlay displays score, lives and mission state. The artwork in docs/references is design material. The game builds its scene at runtime.

## Verification

Run `npm test` for gameplay checks, `npm run build` for a static build in dist and `npm run preview` to serve it. With Chrome installed and Vite running on port 5173, run `node check.mjs` to exercise keyboard and touch controls. Override GAME_URL to use a different local port. Screenshots are saved to game-check.png, plunger-check.png and mobile-check.png.

## Balls and replay

Start with three numbered balls. Each 5,000 points earns an extra ball, including multiple awards on one shot. Banked balls play before the next numbered ball. A drain resets the mission and multiplier, keeps the score and shows a short transition. Play Again or Space starts a new game after the final drain. Personal bests are saved in browser storage when available.

## Soundtrack

Choose **Preview music** on the title screen to hear the melody. Play starts the full 120 BPM arrangement. Press **N** to mute music and **M** to mute effects, or use the note and speaker icons. The browser synthesizes three synchronized 32-second loops after a user gesture. The final layer comes in when all three aliens are lit.

With the Vite server running, `node audio-check.mjs` checks music levels, loop continuity, mute fades and impact peaks in Chrome.
