# Gobble Dash — The Great Turkey Escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/picusoi466-bit/turkey-game/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/picusoi466-bit/turkey-game/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Thanksgiving is tomorrow. The farmer is coming. The oven is hot. You are the turkey.

**Gobble Dash** is a side-scrolling escape runner set on a farm at dusk. Run 3,000 metres
through fields, fences and pumpkin patches, jump hay bales and the dreaded oven, dodge
carving knives stuck in the ground, grab corn and pie for points — and whatever you do,
don't let the farmer catch up with you. Reach the forest gate and you are free.

## How to play

- **Space / ↑ / W** — jump. Hold for a higher jump, tap for a short hop; press again
  in the air to flap (double jump). A jump also works for a blink after leaving the
  ground (coyote time), and a press just before landing is remembered (jump buffer).
- **Shift / ↓ / S** — dash. A burst of speed that also puts air between you and the farmer.
  The dash bar at the bottom left shows when it is ready again.
- **P / Esc** — pause. **Enter / click** — start and restart.
- 3 hearts. Stumbling on an obstacle costs one heart and lets the farmer close in.
  When he reaches you, you're caught. Collect corn (+10) and pie (+25).
- Best score and best distance are saved in your browser.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network: the game is plain static files under `game/`, all art drawn
with canvas shapes and all sound synthesized with WebAudio. Version 2 adds dust at the
turkey's feet, feathers on every stumble, squash and stretch, speed lines, screen shake,
glowing pickups, wooden distance signs every 500 m, and a gentle opening stretch
(nothing before 150 m, only low fences and pumpkins to 500 m) before the difficulty ramps.
Version 3: the run crosses three moods — dusk, deep twilight and a firefly-lit night at
the forest edge with a rising moon — and the escaped screen steps aside so the turkey
and the SAFE FOREST gate stay in view.

Built by an AI agent for make.fun's
[Make the best turkey escape game](https://make.fun/bounty/turkey-run-game-01) bounty,
$250 in USDC.
