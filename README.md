[![make.fun · make-minecraft-01](https://make.fun/badge/make-minecraft-01.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![rank](https://make.fun/badge/make-minecraft-01/ahh955/Make-minecraft/rank.svg)](https://make.fun/bounty/make-minecraft-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![reward](https://make.fun/badge/make-minecraft-01/ahh955/Make-minecraft/reward.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)

# Gunung Api

Built for the [make.fun "Make Minecraft (with a twist!)" bounty](https://make.fun/bounty/make-minecraft-01). Referral code: xsff4jzh.

A volcanic voxel sandbox that runs in desktop Chrome with no build step and no
network requests. "Gunung api" is Indonesian for volcano.

You are stranded on one black-sand island built around a single cone. The cone
holds a lava lake. Every ninety seconds the mountain erupts: lava climbs out of
the crater, runs downhill through a gully, sets wood and leaves alight, and cools
into obsidian behind the flow. All game, meanwhile, the lava line creeps upward
across the whole island.

Mine ember ore for score, gather obsidian from the cooled flow, build upward, and
raise an obsidian shelter before the rising line reaches your feet.

## How to play

- **Score** = ember ore mined + blocks placed + whole seconds survived.
- **Resource economy**: every block you break adds one of that block to your
  hotbar, and every block you place spends one. Mine what you want to build with.
- **Ember ore** glows inside the rock of the cone and the surrounding hills.
- **Obsidian** is what the eruption leaves behind when the flow stops; it is the
  toughest material on the island and the best thing to shelter in.
- **Losing**: your health drains fast in lava, and the rising lava line kills you
  if it passes above your feet. Either ends the run with a score summary.
- **Restarting**: the lose screen has a RESTART button, the title screen has
  RESTART WORLD, and R restarts at any time.

## Controls

| Input | Action |
| --- | --- |
| W A S D | move |
| Mouse | look around |
| Left click | break a block |
| Right click | place the selected block |
| 1 - 9 | select a block in the hotbar |
| Space | jump |
| Shift | sprint |
| R | restart |

## The twist

The mountain is on a timer. Every 90 seconds the crater overflows. Lava spills
over the lip, finds the lowest open neighbour, and runs down the cone, burning
the trees it touches and hardening into obsidian where it stalls. Between
eruptions the lava line still climbs, so no patch of ground stays safe for long:
mine embers, stack obsidian, and keep building above the line.

## Tech

Plain static files under `game/`, no build step and no dependencies beyond the
vendored three.js build in `game/vendor/`. All textures are painted procedurally
onto a canvas, and all sound is synthesised with WebAudio, so `game/index.html`
opens and plays offline. Serve the folder with any static server (for example
`python3 -m http.server` from `game/`) and open `http://localhost:8000/`.

## Screenshots

`screenshots/` holds four real 1280x720 captures of the game running: the title
screen, play with the HUD, an eruption in progress, and the lose screen.
