# GSHS 2 — The Red Smile (3D Horror)

Minecraft-inspired voxel horror survival game made with Three.js.

## Run locally
Install dependencies with `npm install`, then run `npm run dev`. Open the local URL shown by Vite. To make a production build, run `npm run build` (output folder: `dist`).

- VS Code Live Server: open index.html with Live Server.
- Or run `python -m http.server 8000`, then open http://localhost:8000.

## Controls
- WASD / arrow keys: move
- Mouse: look around (click game to capture pointer)
- Space: flashlight burst
- Shift: run
- Touch controls appear on mobile

## Goal
Collect all three glowing fuses and reach the green exit. Avoid the red-eyed mechanical spider monster and its poison orbs.

## Project files
- index.html — page and HUD
- style.css — interface and responsive controls
- game.js — 3D world, player, lighting and objectives
- monster.js — robotic monster, spider legs, claws, spiked tail and poison projectiles
