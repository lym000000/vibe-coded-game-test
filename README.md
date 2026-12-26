# Chain Defense — Fan Spin-off (v9.6)

A zero-dependency HTML5 canvas game: [`index.html`](index.html) (markup + CSS) plus plain global scripts in [`js/`](js/) (`data.js`, `save.js`, `hub.js`, `game.js`) — no build step, no CDN.

> **Disclaimer.** This repo is an unofficial, fan-made, vibe-coded,
> non-commercial hobby project — an experiment in game development
> made locally using **DeepSeek Harness** with the **Muse Glimmer
> 1.5 30B** model by **Meta**, on the author's own machine. It is not affiliated
> with, endorsed by, or connected to Grinding Gear Games (GGG),
> KAYAC, DeepSeek, or any other publisher or rights holder. No
> assets, logos, music, or fonts are copied from any source game —
> everything is drawn / generated in code.
> The design — classes, linked gems, ascendancy at level 5,
> dodge-roll, mana/charges — is documented in [`DESIGN.md`](DESIGN.md).

## Play

- **Hub:** 9 character slots (localStorage) → create (12 classes:
  Warrior, Ranger, Sorceress, Mercenary, Witch, Huntress, Shadow,
  Druid, Monk, Templar, Duelist, Marauder) or load an existing
  character.
- **Move:** WASD / arrows (bottom strip) · **Dodge-roll:** `Space`
- **Aim-fire:** hold left mouse button (release = auto-cast nearest)
- **Second skill:** `2` / `Q` / right-click · **BURST:** `B` (10 charges)
- **Pause:** `P`
- Progress: character level (PoE2 XP table, cap 30), passive tree,
  ascendancy at Lv 5. Runs are infinite waves; boss every 10th wave,
  named bosses from wave 50+ (Ancient from wave 100+), mini-boss
  every 5th non-boss wave.
- Enemies: Goblin, Slime, Bat, Wraith (wave 15), Golem (wave 20),
  Hydra (wave 25), Spectre (wave 30), Revenant (wave 35),
  Abyssal (wave 40), Voidlord (wave 45), Titan (wave 50),
  Cosmic (wave 60), Eternal (wave 70), Godking (wave 80),
  Overlord (wave 90), Void Emperor (wave 100),
  Celestial (wave 110), Omega (wave 120),
  Dreadnought (wave 130), The Destroyer (wave 140),
  Supreme One (wave 150), Architect (wave 160),
  Ultimate (wave 170), The Final One (wave 180),
  The One True (wave 190), Absolute (wave 200),
  Infinity (wave 210), Endbringer (wave 220),
  Finale (wave 230), True Final (wave 240),
  Prime (wave 250), Grand Final (wave 260),
  Omega Prime (wave 270). Difficulty: Normal / Hard /
  Merciless per character. Kill streaks grant score, charges,
  damage, and heals at ×5 / ×10 / ×20 / ×25 / ×50 / ×100 / ×200.
- **Panels:** `I` inventory (loot filter, batch salvage, stash tabs,
  bench) · `L` links / skills & character stats.
- **Test:** `npm install jsdom && node _test.js` (headless smoke test).

## Run locally

Any static server works, e.g.:

```powershell
npx serve .
# or
python -m http.server 8000
```

Then open the printed URL.

## Deploy

GitHub Pages serves this repo from the `main` branch root:

- Repo: https://github.com/lym000000/vibe-coded-game-test
- Live site: https://lym000000.github.io/vibe-coded-game-test/
