# Canoe Camp

A pixel-art Boundary Waters focus timer. Your campsite is the home screen; pick a task and your camper does it while you focus.

## Run it

```powershell
npm start
```

Dev shortcut: `$env:FT_SPEED=60; npm start` makes a 25 min focus last 25 s. `$env:FT_DEBUG=1` prints the page's console errors to the terminal.

Browser preview (no desktop window): `npm run serve`, then open http://localhost:5178.

## Controls

| Key / button | What it does |
|---|---|
| Hover the top edge | Title bar: mini mode, minimize, close (drag it to move the window) |
| `M` | Toggle mini mode (small, always-on-top, bottom-right corner) |
| `Space` | Pause / resume (or start the next focus) |
| Hover the bottom | Pause, Skip, Camp (back to home) |
| `Esc` | Close a menu |

## How a cycle works

Pick a task from **Tasks** at camp:

- **Shore fishing:** cast from the granite point; the break is the walk back along the trail with your catch.
- **Canoe fishing:** out on the lake off the campsite point, with a pair of loons that swim and dive; the break is paddling back toward camp, catch on a stringer.

Focus 25 min → short break 5 min → … after 4 focus sessions → long break 15 min (night at camp, asleep in the tent).

## Settings

- **Time of day:** Auto follows your clock, or pick Dawn, Day, Golden hour, Dusk or Night.
- **Weather:** Auto (rolled every 2 hours) or pick Clear, Haze, Overcast, Fog or Rain. In rain, the camp changes: a dark green tarp goes up between the red pine and the dead snag, the camper cooks on a canister stove underneath, and the fire is out and smoking.
- **End chime:** on or off.

## Code map

- `main.js`: Electron window, mini mode, taskbar flash when a session ends
- `app/js/lighting.js`: time-of-day keyframes, weather presets, colour shader
- `app/js/sprites.js`: palette, character, canoe, tent, trees, rocks
- `app/js/scenes.js`: camp (home and long break), shore fishing, trail
- `app/js/game.js`: timer state machine, HUD, menus

Everything is drawn in code at 320×180 and scaled up. Static scenery is cached, and only the small animated parts redraw at about 12 fps. Drawing pauses while the window is hidden.

## Ambience (planned; not in the app yet)

Public-domain sources (US National Park Service). Please credit "National Park Service":

- Common loon, Yellowstone Lake: https://www.nps.gov/yell/learn/photosmultimedia/sounds-commonloon.htm
- Yellowstone sound library (index; "public domain … may be downloaded and used without limitation"): https://www.nps.gov/yell/learn/photosmultimedia/soundlibrary.htm
- NPS Sound Gallery (rain, thunder, crickets, stream, owls): https://www.nps.gov/subjects/sound/gallery.htm
- Boreal chorus frogs: https://www.nps.gov/yell/learn/photosmultimedia/sounds-chorusfrogs.htm

Gaps (there's no good public-domain recording): campfire crackle, lake lapping and wind in pines. Options are Freesound filtered to the **CC0** license only (check each file's license field), or synthesizing them in code, which is cheap and has no licence questions. Avoid Ambient-Mixer (CC Sampling Plus) and Macaulay Library (not free to reuse).

## Roadmap

Tasks to add (not blueberry picking): cooking, paddling, portaging, collecting firewood, filtering water, pitching camp, reading in the hammock, sitting out a rainstorm, night watch / stargazing, dishes, hiking around the island (maybe).

Later ideas:
- **Trip map:** Each finished focus session moves a canoe along a route of lakes and portages, and a week of sessions becomes a full trip.
- **Catch log:** Fishing catches are already rolled; save them to a journal.
- **Fish to fire:** A fish caught while fishing shows up in the next cooking session.
