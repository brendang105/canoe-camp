# Canoe Camp

A pixel-art Boundary Waters focus timer. Your campsite is the home screen; pick a task and your camper does it while you focus.

![Camp on Fall Lake at golden hour](docs/screens/fall-camp.png)

## Install on a Mac

You need a GitHub account with access to this repo (accept the invitation email first).

1. Sign in to GitHub and open the **[Build for Mac](https://github.com/brendang105/canoe-camp/actions/workflows/mac-build.yml)** runs.
2. Click the newest run with a green tick. At the bottom of its page, under **Artifacts**, click **CanoeCamp-mac** to download it (about 220 MB).
3. Open the download if it didn't unzip itself. Inside is `CanoeCamp-0.1.0-mac.dmg`.
4. Open the `.dmg` and drag **Canoe Camp** into **Applications**.
5. Open Canoe Camp from Applications. The first time, macOS says it can't verify the app (it isn't notarized by Apple). Click **Done**, then go to **System Settings → Privacy & Security**, scroll down to "Canoe Camp was blocked…", click **Open Anyway** and confirm with your password.

After that it opens like any other app. It runs on Apple Silicon and Intel Macs. Your trip and catch log are saved in Documents/Canoe Camp/Saves, separately from the app, so they carry over when you install a newer build the same way (see [Start menu and saves](#start-menu-and-saves)).

Or run it straight from the code: install Node.js 22 or newer from nodejs.org, then in Terminal:

```sh
git clone https://github.com/brendang105/canoe-camp.git
cd canoe-camp
npm install
npm start
```

## Run it

```powershell
npm start
```

Dev shortcut: `$env:FT_SPEED=60; npm start` makes a 25 min focus last 25 s (for testing timers only: the trip still moves at real time, so a sped-up session moves you only a sliver of the way). `$env:FT_DEBUG=1` prints the page's console errors to the terminal.

Browser preview (no desktop window): `npm run serve`, then open http://localhost:5178.

Testing the camps: `npm run camps` (or http://localhost:5178/?test=1 in the browser preview) lets you click any camp on the trip map, or its line in the list of legs, to look at that stop: its camp, its tasks and their scenes. The label at the top left says "Test preview". Click the camp again, or the one you're really at, to go back. Your trip doesn't change.

## Share it

```powershell
npm run dist
```

This builds `dist/CanoeCamp-0.1.0-portable.exe` (about 100 MB, 64-bit Windows; only Electron's English language file is included, since the game is in English), a single file that runs without installing. Each person's trip and catch log are saved on their own computer, in Documents\Canoe Camp\Saves. The .exe isn't code-signed, so the first time it runs Windows shows "Windows protected your PC": click **More info**, then **Run anyway**. The build leaves out the mockups and docs. The icons are `build/icon.png` and `build/icon-mac.png`, drawn by `npx electron tools/make-icon.js`.

### Building the Mac app

A Mac build can't be made on Windows, so GitHub builds it on one of its Macs. Push the code, then run the "Build for Mac" workflow from the repo's Actions tab, or:

```powershell
gh workflow run mac-build.yml
```

When it finishes (two or three minutes once one of GitHub's Macs is free), download the `CanoeCamp-mac` artifact from the run. It holds `CanoeCamp-0.1.0-mac.dmg`, one universal app for Apple Silicon and Intel Macs. On a Mac you can also build it yourself with `npm install` then `npm run dist:mac`, or just run it from the code with `npm install` then `npm start`.

The Mac app is ad-hoc signed but not notarized by Apple (that needs a paid Apple developer account), which is why it needs **Open Anyway** the first time (see Install on a Mac above). Running `xattr -dr com.apple.quarantine "/Applications/Canoe Camp.app"` in Terminal once does the same.

On a Mac the window keeps its own title bar buttons (mini mode, minimize, close), and the menu bar has only the app and Window menus. A finished timer bounces the Dock icon. Mini mode floats over full-screen apps too.

## Start menu and saves

The game opens on a start menu over your camp. It lists the trips: **Boundary Waters** (Fall Lake to Jackfish Bay) shows where you are on it and when you were last there, and what you were doing. Click it, or press `Enter`, to continue to camp. There's room on the menu for more trips to come. **Settings** works from the menu too, and **Quit** closes the app. At camp, **Menu** on the sign takes you back (not during a task, so it can't interrupt a timer).

Progress is saved to plain files in **Documents\Canoe Camp\Saves** (Documents/Canoe Camp/Saves on a Mac), and the menu shows the folder with an **Open folder** link:

- `profile.json`: your settings, and where you last were (the trip, the place, what you were doing and when)
- `boundary-waters.json`: the trip (where you are on the route and the camp tasks done), the cooler and the catch log

Every change is written there as you play. When the app starts, the files win, so you can back them up, or copy the folder to another computer to carry on there. If a file can't be read, it's renamed (`profile.unreadable-….json`) and kept rather than overwritten, and the game carries on from its own copy. The first time you open this version, your existing progress is written out to the folder. The browser preview (`npm run serve`) has no save files: progress stays in that browser.

## Controls

| Key / button | What it does |
|---|---|
| Hover the top edge | Title bar: mini mode, minimize, close (drag it to move the window) |
| `M` | Toggle mini mode (small, always-on-top, bottom-right corner) |
| `Space` | Pause / resume (or start the next focus) |
| Hover the bottom | Pause, Skip, Camp (back to home), Settings (the timer keeps running) |
| `J` | Open or close the catch log (at camp) |
| `T` | Open or close the trip map (at camp) |
| `Esc` | Close a menu |
| `Enter` | On the start menu: continue the trip |

## How a cycle works

Pick a task from **Tasks** at camp:

- **Shore fishing:** cast from the granite point; the break is the walk back along the trail with your catch. (Not at Newton Lake, where the hammock takes its place.)
- **Hammock reading** (Newton Lake only): lie back in the hammock between two red pines and read, with the hammock swaying and a page turning now and then; a chickadee works along a limb and the osprey circles. The break is a nap, book on your chest. In rain a tarp goes up over the hammock, pitched low behind and high in front so you can still see in.
- **Canoe fishing:** out on the lake off the campsite point, with a pair of loons that swim and dive; the break is paddling back toward camp, catch on a stringer.
- **Cooking:** an overhead close-up looking down into the cast-iron pan on the fire-ring grate, with the cook's forearms reaching in. Your most recent catch from either fishing task fries shore-lunch style over potatoes and onions, browning through the session, and the spatula flips a fillet now and then (with no fish in the cooler, it's just potatoes and onions, stirred). In rain, the fire is out: cooking moves under the tarp to a stove on a flat rock, and the cold ring sits in the rain past the drip line. The break is eating off an enamel plate, with coffee.
- **Paddling:** travelling down the lake. The canoe holds its place while the lake slides past in layers (far shore, islands, lily pads, near water, and now and then something close by), with a wake behind and a pair of loons out on the water that swim, dive and come up somewhere else (once you paddle past them, another pair turns up ahead). Each lake looks like itself:
  - **Fall Lake:** wooded islands, lily pads, a reed bed and a granite hump.
  - **Newton Lake:** the narrows. The far shore is close and tall, granite faces go by with jack pines leaning out and cedars hanging over the water, boulders show under the surface, and a merganser leads her brood along the shore.
  - **Pipestone Bay:** open water. The far shore is a thin line, low granite islands go by (white pelicans resting on one, an eagle on a dead pine on another), whitecaps drift past, gulls wheel overhead and a reef breaks the surface close by. The wind is louder.
  - **Jackfish Bay:** the wild rice. A low shore of black spruce and tamarack, rice beds and a beaver lodge, a moose and her calf in the shallows by day, a heron, ducks, lily pads everywhere and cattails passing close, with the frogs and more loons.

  The scene is the lake you're paddling, so leaving Newton Lake's camp you're on Newton Lake, and after the swamp portage, on Jackfish Bay. The paddler only paddles while the focus timer runs: pause and the canoe glides to a stop. The break is drifting, paddle across the gunwales, with a stretch now and then. The HUD shows how far it is to the next portage or campsite, counting down as the session runs: one focus session gets you there, whatever the distance (see below). At a portage landing, paddling no longer moves you on: portage across first.
- **Portaging:** carrying over the portage double-portage style: the canoe across on your shoulders, a walk back for the rest, then the packs across (a Duluth pack on your back and a smaller one on your chest). The whole portage takes one focus session. The walk back, empty-handed, goes quicker than the two carries. Each portage has its own trail: granite and red pines at Newton Falls (with the rapids showing between the trunks as you near the falls), cedar roots, moss and log steps at Pipestone Falls, and a boardwalk through black spruce bog past a beaver pond on the swamp portage. The break is a rest on the trail, sitting on the pack with a drink of water. Once you're across, both focus and break are at the put-in: below the wide ledges of Newton Falls, the narrow chute of Pipestone Falls, or the end of the boardwalk on Jackfish Bay, where a beaver crosses now and then. Portaging is only offered when you're at a portage; otherwise the task card says how far you have to paddle. Once you're across, **Paddle on** (in the bar at the bottom) switches the session to Paddling without restarting the timer, and the next focus carries on as Paddling by itself. Camp is the one you last made: Fall Lake's island until you reach the Newton Lake campsite, then Newton's pine flat, then Pipestone Bay's granite ledge, then Jackfish Bay's marsh-edge camp. The top-left label says where you are on the trip (for example "Below Newton Falls" or "Newton Lake · 1.2 km to camp").

At Newton Lake the tasks have their own scenes: canoe fishing drifts the narrows below the falls, with jack pines on a granite shore, the falls' mist beyond it, and camp in a small clearing under the red pines with a big forest climbing behind it; cooking is on the pine flat's dirt-and-needle floor, by a red pine's roots.

At Pipestone Bay, camp is on a granite ledge high over the open bay: the first camp with a real horizon, whitecaps out on the water and gulls overhead. A rocky island sits off the ledge, where white pelicans rest and now and then glide past in a line, with a low spruce island further out. The rock has lichen, moss in its cracks, blueberry and juniper, a rain pool and a big boulder the glacier left. Camp looks lived in: laundry on a line between the jack pines, life jackets drying, split wood stacked, a water bag hung on the spruce and the coffee pot on the grate. A big jack pine frames the right side. There's no tarp on the bare ledge, so in rain you sit it out in your rain gear and the laundry comes in. Canoe fishing is out on the bay, with the wind-swept point and its eagle on the dead pine on one side, the pelican island in the middle and, on the other, the ledge camp on the mainland with thick woods climbing behind it, and the waves breaking on a boulder. Cooking is on the bare granite, with the ledge's edge and the bay far below on the left. Pipestone's own task, in place of shore fishing, is sitting out the storm. A thunderstorm comes across the bay whatever the weather, so you rig a tarp between two jack pines at the ledge's edge and sit under it on the pack with a hot drink. A dark shelf of cloud hangs over the bay, rain shafts sweep across the water past the pelican island, whitecaps build, and lightning strikes the far shore and lights everything up. A pot set out on the rock catches the rain, and the canoe is flipped further along the ledge. At night a headlamp glows under the tarp. On the break the storm moves off: you step out to the tarp's edge, the light breaks through low in the west, and in daylight a rainbow comes out over the bay.

At Jackfish Bay, the end of the trip, camp is on a grassy rise above a shallow bay of wild rice and lily pads, under a tamarack and a black spruce, with a beaver lodge across the water. A cow moose and her calf wade out to feed by day, a heron stalks the shallows, a hen leads her ducklings through the rice, and at dusk the fireflies come out; at night the Milky Way is overhead. Camp looks lived in: the canoe pulled up with its bow in the rice, the Duluth pack on the grass by the tent door, a paddle leaning on the tent, a water filter on the tamarack and a bug net drying on the spruce. A big black spruce frames the right, with cattails in front. In rain a tarp runs from the spruce to a paddle, over the log. Canoe fishing is in a channel through the rice, with the camp on its rise back to the left, a pair of loons out in the channel and the moose feeding close by; cooking is on the marsh grass, with sedge, sphagnum, Labrador tea, cranberries and the water's edge. Jackfish Bay's own task, in place of shore fishing, is stargazing: lying back on a pad on the grassy rise under the Milky Way, with a meteor now and then, and on the break sitting up with a mug while the northern lights flicker over the north shore. It follows the clock and the weather: by day you watch the clouds, and if it's raining at night a yellow note says there are no stars tonight, try again tomorrow.

By default: focus 25 min → short break 5 min → … after 4 focus sessions → long break 15 min (night at camp, asleep in the tent). All four are adjustable in Settings.

## Screenshots

Taken from the game itself, HUD and all (`npx electron tools/snap-game.js` takes them again, in a throwaway profile that leaves your own trip alone).

| | |
|---|---|
| ![Camp on Fall Lake, the home screen](docs/screens/fall-camp.png)<br>Camp on Fall Lake, the home screen | ![In rain the tarp goes up and you cook on the stove](docs/screens/fall-camp-rain.png)<br>In rain the tarp goes up and you cook on the stove |
| ![Shore fishing from the granite point](docs/screens/shore-fishing.png)<br>Shore fishing from the granite point | ![Canoe fishing off the island at dusk](docs/screens/canoe-fishing.png)<br>Canoe fishing off the island at dusk |
| ![Cooking your catch on the grate](docs/screens/cooking.png)<br>Cooking your catch on the grate | ![Paddling down Fall Lake to the portage](docs/screens/paddling.png)<br>Paddling down Fall Lake to the portage |
| ![Carrying the canoe over the Newton Falls portage](docs/screens/portaging.png)<br>Carrying the canoe over the Newton Falls portage | ![The long break: night at camp](docs/screens/long-break.png)<br>The long break: night at camp |
| ![Newton Lake's pine flat](docs/screens/newton-camp.png)<br>Newton Lake's pine flat | ![Hammock reading at Newton Lake](docs/screens/hammock.png)<br>Hammock reading at Newton Lake |
| ![Canoe fishing below Newton Falls](docs/screens/newton-canoe.png)<br>Canoe fishing below Newton Falls | ![Pipestone Bay's granite ledge](docs/screens/pipestone-camp.png)<br>Pipestone Bay's granite ledge |
| ![Sitting out the storm under the tarp](docs/screens/storm.png)<br>Sitting out the storm under the tarp | ![On the break the storm moves off](docs/screens/storm-break.png)<br>On the break the storm moves off |
| ![Canoe fishing on Pipestone Bay](docs/screens/pipestone-canoe.png)<br>Canoe fishing on Pipestone Bay | ![Jackfish Bay's marsh-edge camp](docs/screens/jackfish-camp.png)<br>Jackfish Bay's marsh-edge camp |
| ![Stargazing at Jackfish Bay](docs/screens/stargazing.png)<br>Stargazing at Jackfish Bay | ![Canoe fishing in the wild rice at dawn](docs/screens/jackfish-canoe.png)<br>Canoe fishing in the wild rice at dawn |

The trip map, paddling up Pipestone Bay to the ledge camp:

![The trip map](docs/screens/trip-map.png)

## Settings

- **Time of day:** Auto follows your clock, or pick Dawn, Day, Golden hour, Dusk or Night.
- **Weather:** Auto (rolled every 2 hours) or pick Clear, Haze, Overcast, Fog or Rain. In rain, the camp changes: a dark green tarp goes up between the red pine and the dead snag, the camper cooks on a canister stove underneath, and the fire is out and smoking. At Newton Lake the tarp is an A-frame between the two near red pines, over the log seat and the hammock. Pipestone Bay's bare ledge has no tarp, so you sit the rain out in your rain gear. At Jackfish Bay a tarp runs from the black spruce to a paddle, over the log.
- **Timer:** focus length (5–90 min), short break (1–15 min), long break (5–60 min), and how many focus sessions come before the long break (1–8). A change takes effect from the next phase.
- **Ambience:** volume from Off to 100% (default 60%). It keeps playing while the window is minimized.
- **Paddling:** a slider for the paddle strokes alone, from Off to 200% (100% is the normal level). Letting go of it plays a sample stroke so you can hear the level.
- **Timer on screen:** Always (the default); Fades away; Leaves, where green leaves drift down and settle over the timer box; or Chickadees, where a twig swings in and four chickadees land on it across the timer. They come after a few seconds of keeping still, and moving the mouse over the window brings the timer back (the leaves blow off in a gust, the chickadees flit away). The timer stays in view while paused, before you start a focus, and for the last minute. Under the open sky while stargazing there's nothing to cover it, so Leaves and Chickadees just fade it. To compare them, including a spruce bough that didn't make it in, run `npm run serve` and open http://localhost:5178/mockups/timer-cover.html.
- **End chime:** on or off.

## Catch log

The little journal in the bottom-right corner at camp (or J) opens the catch log. Every fishing session is logged, skunked ones included, with the fish's length, where you fished from, the time of day and the weather. The log shows totals, the biggest of each species, the 30 most recent entries and the total distance paddled. It's saved in local storage (the newest 1,000 entries).

## The trip

The trip follows a real route in the Boundary Waters, downstream all the way: Fall Lake → Newton Falls portage (80 rods) → Newton Lake → Pipestone Falls portage (90 rods) → Pipestone Bay → the swamp portage (85 rods) → Jackfish Bay. There are campsites on Newton Lake, Pipestone Bay and Jackfish Bay; you start at camp on Fall Lake. Before you can leave a camp, finish one focus session of each of its camp tasks (everything but Paddling and Portaging: at Fall Lake that's shore fishing, canoe fishing and cooking; at Newton Lake, hammock reading, canoe fishing and cooking; at Pipestone Bay, sitting out the storm, canoe fishing and cooking; at Jackfish Bay, the end of the trip, stargazing, canoe fishing and cooking are there to do but nothing is locked). The task list marks each one "Done at this camp" or "To do before you paddle on", and Paddling stays locked until they're all done. A session only counts if the timer runs out: a skipped one doesn't. Paddling always stops when you reach a camp, and its tasks start fresh there. Each leg from one camp to the next takes three focus sessions, at whatever length you set them: one paddling to the portage, one carrying over it, and one paddling on to the next camp. Paddling moves you along the water and Portaging carries you over the portages; the trip only moves while the focus timer runs, and a session you skip only counts the time you put in. The km and rods are the real ones (rounded) and count down as you go, but each stretch takes one session however long it is. The scenes are variations on the real places, not surveys. Progress is saved in local storage.

The folded map in the top-right corner at camp (or T) opens the trip map: a hand-drawn chart of the route as it really winds, from the landing on Fall Lake's south shore up to the northeast, north up narrow Newton Lake, around the point where Pipestone Bay jogs west and up its long arm, then over the swamp portage and back west into Jackfish Bay, with each camp on a point. It shows your canoe (or you, walking a portage), the campsites, the falls and the portage lengths, plus a list of the legs. Hover a leg in the list to light it up on the map. When the trip is done, "Start a new trip" sends you back to Fall Lake.

## Campsite ideas

The camps started as mockups drawn with the game's own painters, and most of them made it in: Newton Lake's pine flat, the granite ledge (moved to Pipestone Bay, with the open bay behind it), the wind-swept point (now seen from the canoe at Pipestone Bay) and Jackfish Bay's marsh-edge camp. One stays as an idea:

### Jackfish Bay B: island camp at the end of the trip

![Jackfish Bay island camp](docs/campsites/jackfish-island.png)

A tiny island with one campsite and one huge white pine. The canoe is flipped on the rocks, gear is drying on a line, and the tent glows from a headlamp. It's the darkest sky of the trip, with the Milky Way overhead and loons calling from every side.

To see all the mockups animated, run `npm run serve` and open http://localhost:5178/mockups/campsites.html. Click a tent on the map to show that stop's camps, and use the Time and Weather menus to see them in any light. `npx electron tools/snap-campsites.js jackfish-island` redoes the picture above.

## Code map

- `main.js`: Electron window, mini mode, taskbar flash when a session ends, and the save files (`FT_SAVES=<folder>` points them somewhere else, for tests)
- `preload.js`: loads the save files into the game before it starts, and passes its saves on to them
- `app/js/lighting.js`: time-of-day keyframes, weather presets, colour shader
- `app/js/sprites.js`: palette, character, canoe, tent, trees, rocks
- `app/js/scenes.js`: camp (home and long break), shore fishing, trail, canoe fishing, paddling (Fall Lake's, shared by the others), cooking
- `app/js/newton.js`: Newton Lake's camp, canoe fishing, paddling and cooking scenes, and the hammock
- `app/js/pipestone.js`: Pipestone Bay's camp, canoe fishing, paddling and cooking scenes, and sitting out the storm
- `app/js/jackfish.js`: Jackfish Bay's camp, canoe fishing, paddling and cooking scenes, and stargazing
- `app/js/trip.js`: the route, where you are on it, and saving it
- `app/js/portage.js`: the portage trails and the put-in scenes (waterfalls, Jackfish Bay)
- `app/js/map.js`: the trip map
- `app/js/audio.js`: synthesized ambience
- `app/js/hudcover.js`: the leaves and chickadees that can cover the timer
- `app/js/game.js`: timer state machine, HUD, the start menu and other menus, cooler, catch log and trip map panel
- `app/mockups/`: the campsite mockups, the timer cover test and the paddling test, all four lakes at once (not loaded by the game)
- `tools/`: `snap-game.js` (the screenshots), `snap-campsites.js` (the mockup pictures), `make-icon.js` (the app icons), `serve.js` (the browser preview)

Everything is drawn in code at 320×180 and scaled up. Static scenery is cached, and only the small animated parts redraw at about 12 fps. Drawing pauses while the window is hidden.

## Ambience

Almost every sound is synthesized live with Web Audio; the two recordings are the paddle stroke and the rod cast (credited below). The mix follows the scene, the time of day and the weather:

- **Always:** gusting wind in the pines, and the lake lapping (louder on the shore and in the canoe, where waves slap the rock and hull).
- **Fire:** crackles, pops and the low breath of the flames at camp and while cooking; embers only at night.
- **Cooking:** the campfire, with the pan giving an occasional snap, crackle or pop while it's on (no steady sizzle); in rain, the canister stove's roar with the same occasional pops.
- **Rain:** steady hiss with drops; under the tarp at camp or while cooking, a pitter on the tarp too. Birds and crickets go quiet.
- **Birds by time of day:** dawn chorus and daytime white-throated sparrows, chickadees and red-eyed vireos; hermit thrushes at golden hour and dusk.
- **Loons:** wails and tremolos echoing over the lake, most often at dusk and dawn and on the canoe trip.
- **Night:** crickets, and now and then a barred owl ("who cooks for you").
- **Newton Lake:** wind and lapping water in the hammock, and the falls faint in the distance while canoe fishing on the narrows.
- **Jackfish Bay:** green frogs calling from the marsh at camp, in the canoe and while stargazing, and the loons calling twice as often out in the canoe.
- **Pipestone Bay:** more wind off the open bay, at camp and out in the canoe. In rain there's no tarp on the ledge, so no pitter on it. Sitting out the storm has heavy rain on the tarp, wind off the bay and thunder rolling in now and then, fading off into the distance on the break.
- **Fishing:** each time you cast (shore fishing and canoe fishing, at every lake), the line whirs off the reel and the lure lands with a small splash just as its ripple shows on the water.
- **Paddling:** a real paddle stroke each time the blade goes in, rotating through four recordings, whenever the camper is paddling (the paddling task, and paddling back from canoe fishing).
- **Portaging:** footsteps in time with the walk (duff and needles, cedar roots, or hollow boardwalk planks), the yoke creaking under the canoe, and the falls: a deep roar under a hiss of spray that grows as you near them and fills the put-in. On the swamp portage and at Jackfish Bay, green frogs, and a beaver's tail slap when it dives.

Paddle strokes: Water_Paddle_med_007, 010, 013 and 014 from the [Water - Paddle Strokes](https://freesound.org/people/EpicWizard/packs/17730/) pack by EpicWizard on Freesound, recorded in the Okanagan, BC. They're CC0 (public domain), so no credit is required, but thanks all the same. Rod cast: [Fishing Reel Cast W/ Splash](https://freesound.org/people/mwchristian95/sounds/725425/) by mwchristian95 on Freesound, also CC0, thanks all the same. The game plays the reel's whir as you cast and the splash when the lure lands, with the low rumble filtered out. The files in `app/sounds/` are Freesound's 128 kbps MP3 previews.

To swap in real recordings later, these are public domain (US National Park Service; please credit "National Park Service"):

- Common loon, Yellowstone Lake: https://www.nps.gov/yell/learn/photosmultimedia/sounds-commonloon.htm
- Yellowstone sound library: https://www.nps.gov/yell/learn/photosmultimedia/soundlibrary.htm
- NPS Sound Gallery (rain, thunder, crickets, stream, owls): https://www.nps.gov/subjects/sound/gallery.htm

Avoid Ambient-Mixer (CC Sampling Plus) and Macaulay Library (not free to reuse); Freesound only if the file is CC0.

## Roadmap

Tasks to add (not blueberry picking): collecting firewood, filtering water, pitching camp, dishes, hiking around the island (maybe). (Sitting out a rainstorm and stargazing are in: Pipestone Bay's and Jackfish Bay's own tasks.)

Later:
- **Package the app:** the portable .exe and icon are done. The Mac build is set up (built on GitHub). Still to come: an installer with a Start-menu shortcut, and notarizing the Mac app.
- **More of the trip:** the route, portages, map and all four camps are in. Still to come: something at camp that grows over the trip so each stop feels further along.

On the back burner (low priority):
- **Shore fishing at Fall Lake only:** shore fishing belongs to the Fall Lake campsite. Each later stop has its own task in its place: Newton Lake has the hammock, Pipestone Bay has sitting out the storm and Jackfish Bay has stargazing.
