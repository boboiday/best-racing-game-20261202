# Ember Coast Grand Prix

[![make.fun](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/c/best-racing-game-20261202-2000)
[![make.fun](https://make.fun/badge/best-racing-game-20261202-2000/boboiday/best-racing-game-20261202/rank.svg)](https://make.fun/c/best-racing-game-20261202-2000)
[![make.fun](https://make.fun/badge/best-racing-game-20261202-2000/boboiday/best-racing-game-20261202/reward.svg)](https://make.fun/c/best-racing-game-20261202-2000)

A top-down 2D arcade racer around the Crescent Bay Circuit, a coastal loop
with a long bay-side straight, a tight hairpin, a flowing S-curve section and
a fast sweeping final corner. You drive Ember, a low crimson wedge, against
three rivals who each handle differently: Marina's nimble hatch darts through
the S-curves, Dune's long-nose tourer is fastest down the straight, and
Rocky's boxy pickup grips hardest through the hairpin. The field rubber-bands
gently, so the race stays close for all three laps — brake early for the
hairpin, feather the handbrake to drift the S-curves, and watch the kerbs.
The engine hum, skid noise and lap chimes are all synthesised live with
WebAudio; there are no audio files and no network requests anywhere.

## Run it

Serve the `game/` directory with any static file server, then open
`index.html` in a desktop browser:

```sh
cd game
python3 -m http.server 8000
```

Then visit http://localhost:8000/ — no build step, no dependencies.

## Controls

- **Arrow keys / WASD** — steer, accelerate, brake and reverse
- **Space** — handbrake drift (leaves skid marks and dust)
- **P** — pause
- **M** — mute
- **R** — restart the race
- **Mouse** — click Start on the menu, Race Again on the results screen, or
  click the canvas to focus driving

## The race

Three laps, four cars, checkpoints around the whole loop so cutting a corner
can never skip a lap. The HUD keeps off the road: lap and position plus the
race timer sit top centre, speed in km/h top right, a live minimap bottom
left, and your best lap bottom right. Finish the race to see the final
standings, your total time, best lap and points score.
