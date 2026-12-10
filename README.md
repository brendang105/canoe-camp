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
- **Cooking:** an overhead close-up looking down into the cast-iron pan on the fire-ring grate, with the cook's forearms reaching in. Your most recent catch from either fishing task fries shore-lunch style over potatoes and onions, browning through the session, and the spatula flips a fillet now and then (with no fish in the cooler, it's just potatoes and onions, stirred). In rain, the fire is out: cooking moves under the tarp to a stove on a flat rock, and the cold ring sits in the rain past the drip line. The break is eating off an enamel plate, with coffee.

By default: focus 25 min → short break 5 min → … after 4 focus sessions → long break 15 min (night at camp, asleep in the tent). All four are adjustable in Settings.

## Settings

- **Time of day:** Auto follows your clock, or pick Dawn, Day, Golden hour, Dusk or Night.
- **Weather:** Auto (rolled every 2 hours) or pick Clear, Haze, Overcast, Fog or Rain. In rain, the camp changes: a dark green tarp goes up between the red pine and the dead snag, the camper cooks on a canister stove underneath, and the fire is out and smoking.
- **Timer:** focus length (5–90 min), short break (1–15 min), long break (5–60 min), and how many focus sessions come before the long break (1–8). A change takes effect from the next phase.
- **Ambience:** volume from Off to 100% (default 60%). It keeps playing while the window is minimized.
- **End chime:** on or off.

## Code map

- `main.js`: Electron window, mini mode, taskbar flash when a session ends
- `app/js/lighting.js`: time-of-day keyframes, weather presets, colour shader
- `app/js/sprites.js`: palette, character, canoe, tent, trees, rocks
- `app/js/scenes.js`: camp (home and long break), shore fishing, trail, canoe fishing, cooking
- `app/js/audio.js`: synthesized ambience
- `app/js/game.js`: timer state machine, HUD, menus

Everything is drawn in code at 320×180 and scaled up. Static scenery is cached, and only the small animated parts redraw at about 12 fps. Drawing pauses while the window is hidden.

## Ambience

Every sound is synthesized live with Web Audio (no recordings, so nothing to license), and the mix follows the scene, the time of day and the weather:

- **Always:** gusting wind in the pines, and the lake lapping (louder on the shore and in the canoe, where waves slap the rock and hull).
- **Fire:** crackles, pops and the low breath of the flames at camp and while cooking; embers only at night.
- **Cooking:** sizzle and spitting oil while the pan is on; the canister stove's roar when cooking in rain.
- **Rain:** steady hiss with drops; under the tarp at camp or while cooking, a pitter on the tarp too. Birds and crickets go quiet.
- **Birds by time of day:** dawn chorus and daytime white-throated sparrows, chickadees and red-eyed vireos; hermit thrushes at golden hour and dusk.
- **Loons:** wails and tremolos echoing over the lake, most often at dusk and dawn and on the canoe trip.
- **Night:** crickets, and now and then a barred owl ("who cooks for you").
- **Paddling back:** a swish and drips on each stroke, in time with the paddle.

To swap in real recordings later, these are public domain (US National Park Service; please credit "National Park Service"):

- Common loon, Yellowstone Lake: https://www.nps.gov/yell/learn/photosmultimedia/sounds-commonloon.htm
- Yellowstone sound library: https://www.nps.gov/yell/learn/photosmultimedia/soundlibrary.htm
- NPS Sound Gallery (rain, thunder, crickets, stream, owls): https://www.nps.gov/subjects/sound/gallery.htm

Avoid Ambient-Mixer (CC Sampling Plus) and Macaulay Library (not free to reuse); Freesound only if the file is CC0.

## Roadmap

Tasks to add (not blueberry picking): paddling, portaging, collecting firewood, filtering water, pitching camp, reading in the hammock, sitting out a rainstorm, night watch / stargazing, dishes, hiking around the island (maybe).

Later ideas:
- **Trip map:** Each finished focus session moves a canoe along a route of lakes and portages, and a week of sessions becomes a full trip.
- **Catch log:** Catches already go into a cooler (saved in local storage, newest 12); show them as a journal.
