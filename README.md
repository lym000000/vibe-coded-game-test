# Neon Snake

A zero-dependency HTML5 canvas game in a single file: [`index.html`](index.html).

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
