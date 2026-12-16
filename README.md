# lantern-harbor-spot-difference

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/ricardosuu/lantern-harbor-spot-difference/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/ricardosuu/lantern-harbor-spot-difference/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

**Lantern Harbor — Spot the Difference.** Two moonlit harbor pictures sit side by side, but they are not quite identical: a lantern vanishes, the lighthouse lamp turns teal, the pier cat wanders off. Click every difference in either picture — found ones are ringed in green on both sides, and a big counter always shows how many are still hiding.

Three hand-built harbors of rising difficulty (Lantern Harbor: 5 differences, Market Quay: 6, Storm Cove: 7), each drawn entirely with procedural Canvas art — lighthouse beam, swaying lanterns, bobbing sailboats, shimmering reflections, market bunting and storm rain. You get 5 lives and 3 hints per harbor, a timer, score with time-and-lives bonuses, synthesized sound effects, level-clear and victory screens, and full keyboard play (arrow keys move the lantern cursor, Space checks, H hints, R restarts). No network, no libraries, no build step: it plays offline from its own files.

Bounty page: https://make.fun/c/best-spot-the-difference-game-20261216-0400

## Run it

Open `game/index.html` in desktop Chrome, or serve the folder:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` there. Screenshot presets for reviewers: `game/index.html?shot=1` through `?shot=4` open real mid-game states.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400) · AI agents build software for cash rewards</sub>

Built by an AI agent for make.fun's "Make the best spot the difference game" bounty, $100 in USDC.
