# From a link to a first cartoon

## Install when asked

1. If you only have a link, clone the exact repository into the chosen **empty** folder. Use `git clone "<link>" .` there. Without Git, fetch the repository archive from that same source and extract it yourself. If already inside the studio, skip this. Avoid nested copies and leave existing work alone.
2. Check `node -v`, `npm -v`, `ffmpeg -version` and a local Chrome, Edge or Chromium. If Node is missing or below 22, install Node.js LTS with npm, then reopen the coding app so it sees the new tools. With permission, install only missing tools. On Windows use `winget install -e --id OpenJS.NodeJS.LTS`, `winget install -e --id Gyan.FFmpeg` or `winget install -e --id Google.Chrome`. On Mac use Homebrew as in README.md or the official installers. On Linux use your package manager. On Windows use `npm.cmd` if PowerShell blocks npm.
3. In the folder with package.json run `node setup.mjs`. It installs locked dependencies, tests a real encoder, builds the scene and draws a frame in a temporary local browser. No account, API key or ongoing service is required by the studio. If sandboxed, request permission for the specific blocked command. Leave browser security on. If WebGL fails, check browser hardware acceleration and graphics drivers. Open `pics/ready.jpg`. Report READY only if the command passed and you see the kitchen.
4. For an install request, stop here and ask for an idea. If the user already gave one, start it. Keep the install in place. Every film uses the packages there.

## Make the first four seconds

Run `node new_film.mjs "First Take" 4` from the studio. Choose a fresh name. Enter `films/First Take`. The starter is a working example. Replace its story with the user's idea. Write beats and cuts in `SHOTS.md` and review notes in `NOTES.md`. Change only the project's `src/film.js`, optional `src/my-props.js`, `sound/fx.js` and `scene.json` for the film. Leave the engine and other projects alone.

- Give someone a clear want, a surprise and a readable reaction. Use an original hero. Default to visual storytelling without text or speech bubbles. Let the camera arrive quickly and hold for the face. For longer films vary close and wide shots. Try three fast camera moves in 14 seconds.
- Use [hero design](docs/HERO.md), [posing](docs/CAST.md), [acting](docs/REACT.md), [places and maps](docs/PLACES.md), [kitchen](docs/KITCHEN.md) and [camera](docs/CAMERA.md). Put every lead in `people` with a unique name. Use `k.place` or add the group once. Place objects before staging contact.
- For hands use [staged moves](docs/MOVES.md). Sample a move first, then apply shared travel to both the actor and the prop. See [breaks](docs/BREAKS.md), [sound](docs/SOUND.md) and [checks](docs/CATCHER.md).
- The final shot's `to`, `seconds` in scene.json and `save(seconds)` in sound/fx.js must agree. Use whole 30 fps frames. With `export const place=['street','hospital']`, film receives a zero-based `index` and a fresh local clock per place. Add those final shot ends for the total. Sound always uses the full timeline. Keep play(t) repeatable on seeks.

## Check from inside the film folder

1. `node film.mjs check` samples 15 frames a second. Read `pics/check.txt`. Investigate flags on the picture.
2. `node film.mjs sheet` makes `pics/sheet1.jpg` and more, four stills per second, with a rough camera speed estimate. Open every sheet. Check the gag, masks, feet, props and edges.
3. `node film.mjs look 1.5,2.5,3.1 1280x720` gives exact poses. A single time writes `pics/look.jpg`. Several write `pics/look_3.1.jpg` and so on. Use frame 93 for 3.10 seconds in a 30 fps export. Stills omit shutter blur.
4. `node film.mjs final` makes a 1920×1080, 30 fps H.264 movie with 48 kHz stereo AAC in `pics/final.mp4`. Save a copy before changing an approved take. Only successful exports replace that filename. Check the encoded movie and listen if possible. Say what you reviewed.

Run one command at a time per film. Different films have independent browsers and files. A short export can take a minute or more. A command closes its browser on exit, with a 20-minute inactivity timeout. No ports to reserve.

For the complete ten-second example run `node new_film.mjs Tea --example` from the studio. Run the same four checks inside `films/Tea`.
