<p align="center"><img src="<img width="710" height="734" alt="logo" src="<img width="512" height="512" alt="icon-512" src="https://github.com/user-attachments/assets/e7559d88-11f3-4b42-b60c-566028e0523a" />
" />
"></p>

<p align="center"><img src="docs/screenshots/banner.png" alt="ZOMBIE RUSH banner" width="100%"></p>
<p align="center"><b>A fast top-down zombie survival shooter for the browser. Plain HTML5 Canvas, no frameworks, no backend.</b></p>
<p align="center">
  <a href="https://zombie-rush-five.vercel.app/"><b>Play live: zombie-rush-five.vercel.app</b></a>
</p>
<p align="center">
  <img alt="HTML5" src="https://img.shields.io/badge/HTML5-Canvas-e34f26">
  <img alt="JavaScript" src="https://img.shields.io/badge/Vanilla-JavaScript-f7df1e">
  <img alt="No dependencies" src="https://img.shields.io/badge/dependencies-none-7dff4f">
  <img alt="Platforms" src="https://img.shields.io/badge/desktop%20%2B%20mobile-supported-e5242b">
</p>

---

## Screenshots

### Desktop

| Main menu | Gameplay |
|---|---|
| ![Main menu](docs/screenshots/menu.png) | ![Gameplay](docs/screenshots/gameplay.png) |

| Weapon shop | Game over |
|---|---|
| ![Weapon shop](docs/screenshots/shop.png) | ![Game over](docs/screenshots/game-over.png) |

| Pause | How to play | Settings |
|---|---|---|
| ![Pause](docs/screenshots/pause.png) | ![How to play](docs/screenshots/how-to-play.png) | ![Settings](docs/screenshots/settings.png) |

### Mobile (landscape)

| Menu | Gameplay with joystick and FIRE button |
|---|---|
| ![Mobile menu](docs/screenshots/mobile-menu.png) | ![Mobile gameplay](docs/screenshots/mobile-gameplay.png) |

## Brand assets

| Logo (transparent) | App icon |
|---|---|
| `docs/logo.png` | `docs/icon-512.png` |

## Overview

You are alone in an infected zone. Zombies pour in from every edge of the screen and chase you. Shoot them, collect coins, and spend the coins on new weapons and upgrades between runs. Each wave is bigger and tougher than the last. The goal is to survive as long as you can and beat your best score.

### Features

- **Waves with rising difficulty:** more zombies, faster spawns, more health and speed every wave.
- **Three zombie types:** walker (balanced), runner (fast, fragile), tank (slow, heavy, big coin reward).
- **Three weapons:** Pistol, Shotgun (7 pellets), Assault Rifle, each with its own damage, fire rate, reload time and magazine size.
- **Shop and upgrades:** buy weapons and upgrade each one through 6 levels using coins earned in play.
- **Swept bullet collision:** fast bullets never skip through a zombie between frames.
- **Desktop and mobile:** keyboard and mouse, or a virtual joystick with a FIRE button that auto-aims.
- **Saved progress:** best score, coins, owned weapons, upgrade levels and audio settings persist in LocalStorage.
- **Synthesized audio:** sound effects and a looping music line generated with the Web Audio API, so there are no audio files to download. Music and effects can be switched off separately.
- **Ad-ready:** rewarded, interstitial and banner hooks live in one object, ready for an approved SDK.
- **Tiny:** the whole game is a few dozen KB and runs offline.

## Controls

| Action | Desktop | Mobile |
|---|---|---|
| Move | W A S D | Left joystick |
| Aim | Mouse | Automatic, toward the nearest zombie |
| Shoot | Left click (hold to fire) | FIRE button |
| Reload | R | R button |
| Switch weapon | 1 / 2 / 3 | Tap the weapon name in the HUD |
| Pause | Esc | Pause button (top right) |

The game also pauses automatically when the tab or window loses focus.

## Weapons

| Weapon | Damage | Fire rate | Reload | Magazine | Price |
|---|---|---|---|---|---|
| Pistol | 25 | 0.30 s | 1.0 s | 12 | Free |
| Shotgun | 14 x 7 pellets | 0.85 s | 1.7 s | 6 | 300 coins |
| Assault Rifle | 17 | 0.09 s | 1.9 s | 30 | 650 coins |

Each upgrade level adds 20% damage, 15% magazine size, a 6% faster reload and a 3% faster fire rate. An upgrade costs 80 coins times the next level number, up to level 6.

## Architecture

### Project structure

```
zombie-rush/
├── index.html      Markup for every screen, HUD and touch control; loads scripts in order
├── style.css       Theme, screens, HUD, shop cards, touch controls
├── storage.js      Store: LocalStorage load/save/reset
├── weapons.js      WEAPONS table, weaponStats(), upgradeCost()
├── zombies.js      ZTYPES, spawnZombie(), updateZombies()
├── ui.js           Ads placeholders, Sfx (Web Audio), UI screens/HUD/shop, button wiring
├── game.js         Game: loop, input, combat, waves, rendering
├── docs/           Logo, icon and screenshots used in this README
└── assets/         images/ and sounds/ (empty, reserved for future art and audio)
```

### Module layers

Scripts are plain globals loaded in a fixed order, so each file may use only the files above it.

```
 storage.js      persistence             (no dependencies)
     |
 weapons.js      weapon data and math    (reads Store)
     |
 zombies.js      enemy data and AI       (pure functions)
     |
 ui.js           screens, HUD, audio,    (reads Store, weapons)
     |           shop, ad hooks
     |
 game.js         engine and rendering    (uses all of the above, exposes Game)
```

`ui.js` calls `Game.start()`, `Game.resume()` and the like only when a button is clicked, which happens after `game.js` has loaded.

### Game state machine

```
            Play                  Esc / blur / tab hidden
  MENU ───────────────▶ PLAY ◀──────────────────────────▶ PAUSE
    ▲                    │   ▲                              │
    │                    │   └──── Revive (rewarded ad) ──┐  │
    │      health <= 0   ▼                                │  │
    └─────────────── GAME OVER ───────────────────────────┘  │
    ▲                                                        │
    └──────────────────── Quit to menu ──────────────────────┘
```

### Frame loop

`requestAnimationFrame` drives everything. Each frame:

1. Compute `dt` (clamped to 50 ms so a lag spike or a returning tab cannot teleport entities).
2. If playing: **update**, in this order:
   1. Read input and move the player (keyboard plus joystick, normalized so diagonals are not faster).
   2. Aim (mouse on desktop, nearest zombie on touch).
   3. Fire and reload timers.
   4. Wave spawning, wave-clear detection and next-wave setup.
   5. `updateZombies()`: chase the player and apply contact damage on a cooldown.
   6. Bullets: move, test against zombies, apply damage, award score and coins.
   7. Particles.
   8. HUD refresh.
3. **Draw** the grid, particles, zombies, bullets, player, and the low-health vignette.

### Combat and collision

Bullets travel up to about 900 px/s, which is more than a zombie's width per frame at low frame rates. To avoid tunnelling, each bullet is tested as a **line segment** from its old to its new position against each zombie circle. The closest point on the segment to the zombie center is found by projection, and a hit is a distance below `zombie radius + bullet radius`. Zombie-versus-player contact is a simple circle overlap test.

### Waves and difficulty

- Wave size is `6 + 4 x wave`.
- Spawn interval is `max(0.25 s, 1.1 s - 0.06 x wave)`.
- Zombie health scales by `1 + 0.1 x (wave - 1)`, speed by `1 + 0.025 x wave`.
- Runners appear from wave 2 and tanks from wave 4.
- Clearing a wave pays `5 x wave` coins, `50 x wave` score and heals 10 health.

### Data model (LocalStorage)

Stored under one key, `zombieRush_v1`:

```json
{
  "best": 0,
  "coins": 0,
  "owned": { "pistol": 1 },
  "lv": { "pistol": 0, "shotgun": 0, "rifle": 0 },
  "sel": "pistol",
  "music": true,
  "sfx": true
}
```

Coins earned during a run are banked when the run ends or when you quit to the menu.

### Performance notes

- Entities live in flat arrays. Removal swaps the last item into the freed slot and pops, so nothing is shifted or reallocated.
- Particles are capped at 150.
- HUD values are cached, and the DOM is written only when a value actually changes.
- The canvas is scaled for `devicePixelRatio` (capped at 2) and re-sized on every `resize` event.
- Zombies push apart from each other so a horde spreads around the player instead of stacking.
- Listeners are attached once at startup, and the game keeps no timers except the music interval, which is cleared on pause and game over.

## Run locally

No build step and no install.

```bash
git clone <your-repo-url>
cd zombie-rush
npx serve .          # or: python3 -m http.server 8000
```

Then open the address it prints. Opening `index.html` directly in a browser also works.

## Deploy

- **Vercel:** run `vercel` inside the folder (framework: Other, no build command), then `vercel --prod`.
- **Netlify:** drag the folder onto app.netlify.com/drop.

## Ads and monetization hooks

All ad code lives in the `Ads` object at the top of `ui.js`. It ships as empty placeholders and displays nothing until you connect an approved SDK.

| Hook | Purpose |
|---|---|
| `rewardedReady()` | Return true when a rewarded ad is loaded. The "Watch ad to revive" button appears only then. |
| `showRewarded(onReward)` | Show the ad and call `onReward()` only when the reward is earned. |
| `showInterstitial()` | Called after every third finished session. |
| `mountBanner(el)` | Render a banner into `#adBanner` on the main menu. |

## Roadmap

- Real sprites and recorded audio in `assets/`
- Boss zombies and power-ups
- Online leaderboard
- Portrait-tuned mobile layout

## License

Add the license of your choice here (for example MIT).
