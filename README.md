# What If Studio

Make short 3D cartoons with Claude or Codex. Describe an idea in one sentence. Your AI writes the scene, moves the camera and renders a video with sound effects on your computer.

## Start here

1. Open an empty folder in Claude Code or Codex on your computer. Use a version that can work with local files and run commands.
2. Paste the link to this GitHub page and say **“Install this for me. Follow START.md and show me the test picture.”**
3. When you see the kitchen, try **“A cake jumps off the table just as a kid reaches for it. Make four seconds first.”**

You can change the character, add props, fly through a window or switch to a street, a garden, a school hallway, a lunch hall or a hospital. The built-in sounds include footsteps, crashes and cartoon squeaks. Spoken dialogue needs a separate recording.

## What the installer uses

The AI should read START.md, get this folder, check the tools and run `node setup.mjs`. You may have to approve installs. The first run needs internet. You can use a computer with Chrome, Edge or Chromium and working WebGL 2.

- **Windows** — Node.js 22 or newer with npm, FFmpeg and Chrome or Edge. If anything is missing, the AI can use Windows Package Manager. Reopen your coding app after installing.
- **Mac** — Node.js 22 or newer with npm, FFmpeg and Chrome, Chromium or Edge. With Homebrew, the AI can install missing tools using `brew install node ffmpeg` and `brew install --cask google-chrome`. Reopen your coding app.

The test succeeds when you see **READY** and `pics/ready.jpg`. Each project has its own folder inside `films`. The movie is `pics/final.mp4` inside that project.

## If something looks wrong

Tell the AI the time and the problem. Try “At 2.5 seconds the cake blocks her face. Show me the frame, fix it and check the new video.” If setup stops, paste the last error into the same chat. You never need to start a server.

You can earn money from your finished videos. Please keep the studio files private. See [the license](LICENSE.txt).
