# Canoe Camp

A pixel-art Boundary Waters focus timer. Your campsite is the home screen; pick a task and your camper does it while you focus.

## Run it

```powershell
npm start
```

Dev shortcut: `$env:FT_SPEED=60; npm start` makes a 25 min focus last 25 s (for testing timers only: distance paddled and portaged still counts real time, so it never moves you along the trip faster). `$env:FT_DEBUG=1` prints the page's console errors to the terminal.

Browser preview (no desktop window): `npm run serve`, then open http://localhost:5178.

## Controls

| Key / button | What it does |
|---|---|
| Hover the top edge | Title bar: mini mode, minimize, close (drag it to move the window) |
| `M` | Toggle mini mode (small, always-on-top, bottom-right corner) |
| `Space` | Pause / resume (or start the next focus) |
| Hover the bottom | Pause, Skip, Camp (back to home) |
| `J` | Open or close the catch log (at camp) |
| `T` | Open or close the trip map (at camp) |
| `Esc` | Close a menu |

## How a cycle works

Pick a task from **Tasks** at camp:

- **Shore fishing:** cast from the granite point; the break is the walk back along the trail with your catch.
- **Canoe fishing:** out on the lake off the campsite point, with a pair of loons that swim and dive; the break is paddling back toward camp, catch on a stringer.
- **Cooking:** an overhead close-up looking down into the cast-iron pan on the fire-ring grate, with the cook's forearms reaching in. Your most recent catch from either fishing task fries shore-lunch style over potatoes and onions, browning through the session, and the spatula flips a fillet now and then (with no fish in the cooler, it's just potatoes and onions, stirred). In rain, the fire is out: cooking moves under the tarp to a stove on a flat rock, and the cold ring sits in the rain past the drip line. The break is eating off an enamel plate, with coffee.
- **Paddling:** travelling down the lake. The canoe holds its place while the lake slides past in layers (far treeline, islands, lily pads, near water, and now and then a reed bed or a granite hump close by), with a wake behind and a pair of loons out on the water that swim, dive and come up somewhere else (once you paddle past them, another pair turns up ahead). The paddler only paddles while the focus timer runs: pause and the canoe glides to a stop. The break is drifting, paddle across the gunwales, with a stretch now and then. The HUD shows how far it is to the next portage or campsite, and paddling moves you along the trip (see below). At a portage landing, paddling no longer moves you on: portage across first.
- **Portaging:** carrying over the portage double-portage style: the canoe across on your shoulders, a walk back for the rest, then the packs across (a Duluth pack on your back and a smaller one on your chest). Loaded you walk about 2.5 km/h and empty about 4, so an 80-rod portage takes close to one 25-minute focus. Each portage has its own trail: granite and red pines at Newton Falls (with the rapids showing between the trunks as you near the falls), cedar roots, moss and log steps at Pipestone Falls, and a boardwalk through black spruce bog past a beaver pond on the swamp portage. The break is a rest on the trail, sitting on the pack with a drink of water. Once you're across, both focus and break are at the put-in: below the wide ledges of Newton Falls, the narrow chute of Pipestone Falls, or the end of the boardwalk on Jackfish Bay, where a beaver crosses now and then. Portaging is only offered when you're at a portage; otherwise the task card says how far you have to paddle. Once you're across, **Paddle on** (in the bar at the bottom) switches the session to Paddling without restarting the timer, and the next focus carries on as Paddling by itself. Until the campsite scenes for each stop are in, camp looks the same everywhere, but its top-left label says where you are on the trip (for example "Below Newton Falls" or "Newton Lake · 1.2 km to camp").

By default: focus 25 min → short break 5 min → … after 4 focus sessions → long break 15 min (night at camp, asleep in the tent). All four are adjustable in Settings.

## Settings

- **Time of day:** Auto follows your clock, or pick Dawn, Day, Golden hour, Dusk or Night.
- **Weather:** Auto (rolled every 2 hours) or pick Clear, Haze, Overcast, Fog or Rain. In rain, the camp changes: a dark green tarp goes up between the red pine and the dead snag, the camper cooks on a canister stove underneath, and the fire is out and smoking.
- **Timer:** focus length (5–90 min), short break (1–15 min), long break (5–60 min), and how many focus sessions come before the long break (1–8). A change takes effect from the next phase.
- **Ambience:** volume from Off to 100% (default 60%). It keeps playing while the window is minimized.
- **Paddling:** a slider for the paddle strokes alone, from Off to 200% (100% is the normal level). Letting go of it plays a sample stroke so you can hear the level.
- **End chime:** on or off.

## Catch log

The little journal in the bottom-right corner at camp (or J) opens the catch log. Every fishing session is logged, skunked ones included, with the fish's length, where you fished from, the time of day and the weather. The log shows totals, the biggest of each species, the 30 most recent entries and the total distance paddled. It's saved in local storage (the newest 1,000 entries).

## The trip

The trip follows a real route in the Boundary Waters, downstream all the way: Fall Lake → Newton Falls portage (80 rods) → Newton Lake → Pipestone Falls portage (90 rods) → Pipestone Bay → the swamp portage (85 rods) → Jackfish Bay. There are campsites on Newton Lake, Pipestone Bay and Jackfish Bay; you start at camp on Fall Lake. Paddling moves you along the water (4.5 km/h of focus time) and Portaging carries you over the portages. Distances are rounded and the scenes are variations on the real places, not surveys. Progress is saved in local storage.

The folded map in the top-right corner at camp (or T) opens the trip map: a hand-drawn chart of the route with your canoe on it (or you, walking a portage), the campsites, the falls and the portage lengths, plus a list of the legs. Hover a leg in the list to light it up on the map. When the trip is done, "Start a new trip" sends you back to Fall Lake.

## Code map

- `main.js`: Electron window, mini mode, taskbar flash when a session ends
- `app/js/lighting.js`: time-of-day keyframes, weather presets, colour shader
- `app/js/sprites.js`: palette, character, canoe, tent, trees, rocks
- `app/js/scenes.js`: camp (home and long break), shore fishing, trail, canoe fishing, paddling, cooking
- `app/js/trip.js`: the route, where you are on it, and saving it
- `app/js/portage.js`: the portage trails and the put-in scenes (waterfalls, Jackfish Bay)
- `app/js/map.js`: the trip map
- `app/js/audio.js`: synthesized ambience
- `app/js/game.js`: timer state machine, HUD, menus, cooler, catch log and trip map panel

Everything is drawn in code at 320×180 and scaled up. Static scenery is cached, and only the small animated parts redraw at about 12 fps. Drawing pauses while the window is hidden.

## Ambience

Almost every sound is synthesized live with Web Audio; the one recording is the paddle stroke (credited below). The mix follows the scene, the time of day and the weather:

- **Always:** gusting wind in the pines, and the lake lapping (louder on the shore and in the canoe, where waves slap the rock and hull).
- **Fire:** crackles, pops and the low breath of the flames at camp and while cooking; embers only at night.
- **Cooking:** sizzle and spitting oil while the pan is on; the canister stove's roar when cooking in rain.
- **Rain:** steady hiss with drops; under the tarp at camp or while cooking, a pitter on the tarp too. Birds and crickets go quiet.
- **Birds by time of day:** dawn chorus and daytime white-throated sparrows, chickadees and red-eyed vireos; hermit thrushes at golden hour and dusk.
- **Loons:** wails and tremolos echoing over the lake, most often at dusk and dawn and on the canoe trip.
- **Night:** crickets, and now and then a barred owl ("who cooks for you").
- **Paddling:** a real paddle stroke each time the blade goes in, rotating through four recordings, whenever the camper is paddling (the paddling task, and paddling back from canoe fishing).
- **Portaging:** footsteps in time with the walk (duff and needles, cedar roots, or hollow boardwalk planks), the yoke creaking under the canoe, and the falls: a deep roar under a hiss of spray that grows as you near them and fills the put-in. On the swamp portage and at Jackfish Bay, green frogs, and a beaver's tail slap when it dives.

Paddle strokes: Water_Paddle_med_007, 010, 013 and 014 from the [Water - Paddle Strokes](https://freesound.org/people/EpicWizard/packs/17730/) pack by EpicWizard on Freesound, recorded in the Okanagan, BC. They're CC0 (public domain), so no credit is required, but thanks all the same. The files in `app/sounds/` are Freesound's 128 kbps MP3 previews.

To swap in real recordings later, these are public domain (US National Park Service; please credit "National Park Service"):

- Common loon, Yellowstone Lake: https://www.nps.gov/yell/learn/photosmultimedia/sounds-commonloon.htm
- Yellowstone sound library: https://www.nps.gov/yell/learn/photosmultimedia/soundlibrary.htm
- NPS Sound Gallery (rain, thunder, crickets, stream, owls): https://www.nps.gov/subjects/sound/gallery.htm

Avoid Ambient-Mixer (CC Sampling Plus) and Macaulay Library (not free to reuse); Freesound only if the file is CC0.

## Roadmap

Tasks to add (not blueberry picking): collecting firewood, filtering water, pitching camp, reading in the hammock, sitting out a rainstorm, night watch / stargazing, dishes, hiking around the island (maybe).

Later:
- **Package the app:** an installer with a Start-menu shortcut and an app icon.
- **More of the trip:** the route, portages and map are in. Still to come: a camp scene for each stop (Newton Lake, Pipestone Bay, Jackfish Bay), and paddling scenes that look like each lake.
