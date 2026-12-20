# ZOMBIE RUSH

A fast top-down zombie survival shooter that runs in the browser. Built with HTML5 Canvas, CSS and vanilla JavaScript. No frameworks and no backend.

**Play live:** https://zombie-rush-five.vercel.app/

## About

Zombies attack from every side. Shoot them, earn coins, and spend the coins on new weapons and upgrades. Each wave is bigger and tougher than the last. Survive as long as you can and beat your best score.

## Features

- Waves of increasing difficulty with three zombie types (walker, runner, tank)
- Three weapons: Pistol, Shotgun and Assault Rifle
- Weapon shop with coin-based purchases and upgrades
- Score, coins and high score saved in LocalStorage
- Pause, game over and restart screens
- Sound effects and background music, with mute options
- Desktop and mobile controls

## Controls

| Action | Desktop | Mobile |
|---|---|---|
| Move | W A S D | Left joystick |
| Aim | Mouse | Automatic |
| Shoot | Left click | FIRE button |
| Reload | R | R button |
| Switch weapon | 1 / 2 / 3 | Tap weapon name |
| Pause | Esc | Pause button |

## Run locally

```bash
git clone <your-repo-url>
cd zombie-rush
npx serve .
```

Or just open `index.html` in a browser.

## Project structure

```
zombie-rush/
├── index.html    Screens, HUD and touch controls
├── style.css     Styling
├── game.js       Game loop, input, combat, rendering
├── ui.js         Menus, HUD, shop, audio, ad placeholders
├── weapons.js    Weapon stats and upgrades
├── zombies.js    Zombie types and behavior
├── storage.js    LocalStorage saving
└── assets/       Reserved for images and sounds
```

## Deploy

- **Vercel:** run `vercel --prod` in the project folder.
- **Netlify:** drag the folder onto app.netlify.com/drop.

## Tech

HTML5, CSS3, JavaScript (ES6), Canvas API, Web Audio API, LocalStorage.
