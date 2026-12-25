# Neon Snake

A zero-dependency HTML5 canvas game in a single file: [`index.html`](index.html).

> **Disclaimer.** This repo is an unofficial, fan-made, vibe-coded,
> non-commercial hobby project — an experiment in game development
> made locally using **DeepSeek Harness** with the **Muse Glimmer
> 1.5 30B** model by **Meta**, on the author's own machine. It is not affiliated
> with, endorsed by, or connected to Grinding Gear Games (GGG),
> KAYAC, DeepSeek, or any other publisher or rights holder. No
> assets, logos, music, or fonts are copied from any source game —
> everything is drawn / generated in code.
> The next game in this repo (see [`DESIGN.md`](DESIGN.md)) is a
> spin-off inspired by Spell Chain Defense and Path of Exile 2, not a
> 1-to-1 copy. See the Credits & IP section in `DESIGN.md`.

## Next game

The Snake game above is only a placeholder test. The real design —
classes, linked gems, ascendancy at level 5, dodge-roll, mana/charges —
is documented in [`DESIGN.md`](DESIGN.md).

## Play

- **Steer:** Arrow keys or WASD (on-screen D-pad on mobile)
- **Pause:** `P` · **Restart:** `R` · **Sound:** `M` · **Start:** `Enter`
- Eat red orbs (+10). Every 5 orbs you level up and the game speeds up.
- A golden bonus orb (+50) appears on level-up and expires after ~6 seconds.
- High score is stored in `localStorage`.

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
