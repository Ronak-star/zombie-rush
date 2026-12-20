# ZOMBIE RUSH

## Run in VS Code
1. Open the `zombie-rush` folder in VS Code.
2. Install the "Live Server" extension, right-click `index.html`, choose "Open with Live Server".
   (Or run `npx serve .` / `python3 -m http.server` in the folder.) Opening index.html directly also works.

## Deploy
- **Netlify:** drag the `zombie-rush` folder onto app.netlify.com/drop.
- **Vercel:** `npm i -g vercel`, then run `vercel` inside the folder (framework: Other, no build command, output directory `.`).

## CrazyGames publishing
1. Create a developer account at developer.crazygames.com and read their game requirements.
2. Zip the folder so `index.html` is at the zip root.
3. Add the CrazyGames HTML5 SDK `<script>` to index.html and implement it inside the `Ads` object in `ui.js`.
4. Call their gameplay start/stop events from `Game.start`, `pause`, `gameOver` in `game.js`.
5. Remove any other ad code, then upload and submit for review.

## Connecting an approved ad SDK
All ad hooks live in the `Ads` object at the top of `ui.js`:
- `rewardedReady()`: return true when a rewarded ad is loaded. The "Watch ad to revive" button only appears then.
- `showRewarded(onReward)`: show the ad and call `onReward()` only when the player earns the reward.
- `showInterstitial()`: runs every 3rd finished session (see `onSessionEnd`).
- `mountBanner(el)`: render the banner into `#adBanner` on the main menu.
Mute game audio during ads and follow the SDK provider's policies.
