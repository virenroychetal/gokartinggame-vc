# GoKarto

A 3D kart racing game that runs in the browser. No build step: the files are served as they are.

## Where things live

| To change | Edit |
| --- | --- |
| A circuit | `js/data/tracks.js` |
| Teams and sponsors | `js/data/teams.js` |
| Driver names | `js/data/drivers.js` |
| What the commentator says | `js/data/commentary-lines.js` |
| Screen styling | `css/style.css` |
| Home screen and pause menu | `js/ui/menu.js` |
| Race screen (leaderboard, map, speed) | `js/ui/hud.js` |
| Buttons, tilt, keyboard, vibration | `js/ui/controls.js` |
| Home stage and podium | `js/ui/showroom.js` |
| Scenery, road, landmarks, weather | `js/world/` |
| Kart models and driving | `js/karts/` |
| Qualifying, race, penalties, results | `js/race/` |
| Sound and commentary | `js/audio/` |
| Multiplayer | `js/net/` |
| Voice recordings | `audio/voices.js` |
| Third-party code | `lib/` |

## Rules of the code

- The scripts are plain (not modules) and share one scope. The order in `index.html` matters.
  Code that runs as a file loads may only use things from that file or an earlier one.
- A new script file needs a line in `index.html` and in the `FILES` list in `sw.js`.
- Only the Supabase *publishable* key belongs in the game. Never add a secret or service key.

## Run and check

    npm install
    npm start        # opens a local server
    npm run check    # finds misspelt or missing names and files left out of offline support
