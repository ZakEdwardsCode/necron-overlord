# NECRON — Wrath of the Tomb World

A fast 3D third-person swarm shooter set in the Warhammer 40,000 universe. You play as a Necron Overlord on a tomb world. Fight waves of invaders: Chaos Cultists, Hormagaunts, Chaos Space Marines, Ork Nobs and Thousand Sons Sorcerers. A Chaos Warlord boss comes every fifth wave.

**Play now:** https://necron-overlord-gjuu3o-preview.freebuff.site/

## Features

- Third-person camera over the right shoulder. The centre crosshair is the aim point. Bullets hit what the crosshair points at, including the floor.
- Big swarm waves with the "SWARM HARD" / "MEGA ZERG" mode. A boss comes every 5th wave.
- Hand-built 3D models for the Overlord, all enemies and the bosses. No external model files.
- A tomb world map with a monolith, a gate, pylons, walls, cover and guardians.
- Wall and obstacle collision.
- Works offline as a web app (service worker cache).

## Controls

| Key | Action |
| --- | --- |
| W A S D | Move |
| Mouse | Look (click the game to lock the mouse) |
| Left mouse (hold) | Fire Gauss rifle |
| V | Sword slash |
| Right mouse / Q | Tesla arc |
| Space / Shift | Dash |
| E | Pulse |
| F | Fullscreen |
| P / Esc | Pause |
| M | Mute |

## Run locally

The game uses ES modules, so it needs a local web server. For example:

```
npx serve .
```

Then open http://localhost:3000 in a browser.

## Project layout

- `index.html`, `style.css` — page and UI
- `game3d.js` — game loop, input, waves and combat
- `world3d.js` — renderer, map assembly and enemy instancing
- `engine/` — camera, collision and swarm scaling
- `map/` — map parts and textures
- `models/` — 3D model builders (Overlord, enemies, bosses)
- `vendor/` — Three.js r170
- `site/` — static site deploy config
- `agents/` — live agent control panel used to build the game

## Tech

- Three.js r170 (vendored, no build step)
- Plain JavaScript ES modules
- Service worker for offline play

## Credits

Built with Freebuff agents. Warhammer 40,000 and Necrons are trademarks of Games Workshop. This is a fan project and is not affiliated with Games Workshop.
