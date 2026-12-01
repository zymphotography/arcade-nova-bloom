# arcade-nova-bloom

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/zymphotography/arcade-nova-bloom/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/zymphotography/arcade-nova-bloom/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

Nova Bloom is a neon garden arcade game: pilot a firefly ship through a blooming nebula, blast thorn mites, spore pods and wasp blooms, chain kills into combos, catch nectar for bonus points, and survive the escalating waves. One rule learned in ten seconds, a hundred rounds to master.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

To play it in a browser instead, run `node serve.ts` and open http://localhost:8080 in desktop Chrome. WASD / arrows to fly, mouse to aim, hold click or Space to fire. P pauses, M mutes, R restarts after game over.

## How it is built

- `game/` — the playable game as static files: `index.html` plus ES modules under `game/src/`, one file per job (config, random, input, audio, entities, waves, render, shots, game, main). No libraries, no network requests, no build step.
- `main.ts` — the hand-in program (Node 22): copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the kit's vendored library.
- `screenshots/` — four real renders of the game's own code, staged with `?shot=title|action|swarm|over&seed=7`: the action cover, the title screen, a late-wave swarm, and game over with the final score.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

<sub>Entered on [make.fun](https://make.fun/?ref=fptfxdyj&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
