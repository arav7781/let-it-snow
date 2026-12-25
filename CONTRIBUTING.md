# Contributing

Thank you for looking in. The most useful thing that you can send is a page on which it went wrong, or an agent or a framework
with which you tried it and what happened. [Open an issue](https://github.com/arav7781/let-it-snow/issues) for either.

## Run the demo

There is nothing to install and nothing to build. In the folder of the repository:

```bash
python3 -m http.server
```

Then open `http://localhost:8000/demo/`. It imports the skill's own files, so a change in `skills/let-it-snow/assets/snow.js` is
there when you load the page again.

## Look at what you changed

```bash
node skills/let-it-snow/scripts/look.mjs http://localhost:8000/demo/ --out /tmp/snow
```

This takes pictures by day, by night, on a phone, with less motion and switched off, and runs `check()` in each. It needs Node 18 or
newer and a Chrome, Edge, Brave or Chromium. Please open the pictures: the script sees what is broken, not what is ugly.

## What a good change looks like

- **It stays calm.** Few flakes, slow ones, and never in front of something that is read.
- **It stays small.** One file, no dependencies, no build step. Something that only a few need goes into
  `references/extras.md` and not into the engine.
- **It leaves the page alone.** Nothing on it moves, no clicks are taken, and `stop()` puts everything back.
- **It is for everybody.** Less motion, a switch, words with a contrast of 4.5.
- **It is true.** What the README and the skill say was tried, was tried. If you tried it in Firefox or with Vue, say so there.

If you change what the skill tells an agent, try it: give the skill to an agent on an app that has never seen it, say only
"make my site Christmassy", and look at what comes out.

## Where things are

| | |
|---|---|
| `skills/let-it-snow/SKILL.md` | What the agent reads first |
| `skills/let-it-snow/references/` | What it reads when it needs to |
| `skills/let-it-snow/assets/` | The engine, its styles and types, the React components |
| `skills/let-it-snow/scripts/` | The two tools that the agent runs |
| `demo/` | The demo page |
| `docs/` | How the engine works |
| `assets/` | The pictures for this repository, and for sharing it |
| `.claude-plugin/` | What makes it a plugin for Claude Code |
