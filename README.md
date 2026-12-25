<div align="center">

<img alt="Let it snow. An agent skill that puts snow on your app. The words are red letters with snow lying on every one of them, between a switch that is on and five bars that say how much." src="assets/banner.png" width="100%">

<br>

[![Licence: MIT](https://img.shields.io/badge/licence-MIT-2f79ad?style=flat-square)](LICENSE)
[![For: Claude Code, Cursor, Copilot, Codex](https://img.shields.io/badge/for-Claude%20Code%20%C2%B7%20Cursor%20%C2%B7%20Copilot%20%C2%B7%20Codex-17563f?style=flat-square)](#install)
[![Dependencies: 0](https://img.shields.io/badge/dependencies-0-17563f?style=flat-square)](#what-you-get)
[![Size: 15 kB minified and gzipped](https://img.shields.io/badge/size-15%20kB%20min%2Bgzip-17563f?style=flat-square)](#accessibility-and-cost)

**[Install](#install)** · **[What to say](#what-to-say-to-your-agent)** · **[What you get](#what-you-get)** · **[Without an agent](#without-an-agent)** · **[Options](#options-and-colours)** · **[Cost](#accessibility-and-cost)** · **[In January](#in-january)** · **[Questions](#questions)**

</div>

---

Say "make my site Christmassy" to your coding agent, and your web app gets snow that falls behind the page and really lies
on things: on the cards, on the menu, on the letters of the headline.

<img alt="The demo page at night. The pointer chooses more snow, and it lies deeper. Then it brushes the snow off a card in a puff of powder, turns night into day, and switches the snow off." src="assets/demo.gif" width="100%">

## Install

Let it snow is a *skill*: a folder of instructions and code that a coding agent opens when you ask for something like this.

### Claude Code

Type these two lines in Claude Code, one after the other:

```text
/plugin marketplace add arav7781/let-it-snow
/plugin install let-it-snow@let-it-snow
```

If it asks who it is for, choose *Install for you (user scope)*.

Or one line in a terminal, with Claude Code 2.1.292 or newer:

```bash
claude plugin install let-it-snow --marketplace arav7781/let-it-snow
```

Or as a plain folder, without the plugin:

```bash
git clone --depth 1 https://github.com/arav7781/let-it-snow /tmp/let-it-snow
mkdir -p ~/.claude/skills
cp -R /tmp/let-it-snow/skills/let-it-snow ~/.claude/skills/
```

### Cursor, Copilot, Codex and others

They all read the folder `~/.agents/skills`, so one copy does for all of them:

```bash
git clone --depth 1 https://github.com/arav7781/let-it-snow /tmp/let-it-snow
mkdir -p ~/.agents/skills
cp -R /tmp/let-it-snow/skills/let-it-snow ~/.agents/skills/
```

To have it in one project only, copy it to `.agents/skills` in that project (for Claude Code: `.claude/skills`).

The agent picks the skill by itself when you ask for snow. To call it by name:

| Agent | Type |
|---|---|
| Claude Code | `/let-it-snow`, or `/let-it-snow:let-it-snow` if you installed the plugin |
| Cursor (now called Grok Build), GitHub Copilot, Antigravity | `/let-it-snow` |
| Codex | `$let-it-snow` |
| OpenCode | `@let-it-snow` |
| Gemini CLI | nothing: it finds the skill and asks you before it uses it |

<details>
<summary><b>Other ways to install it</b></summary>

<br>

- **With the GitHub CLI** (2.90 or newer), for any agent:
  `gh skill install arav7781/let-it-snow let-it-snow --dir ~/.agents/skills`
- **With Node**, for any agent: `npx skills add arav7781/let-it-snow`
- **In VS Code, without a terminal:** open the Command Palette, run *Chat: Install Plugin from Source*, and enter
  `https://github.com/arav7781/let-it-snow`
- **In Codex, without a terminal:** type
  `$skill-installer install https://github.com/arav7781/let-it-snow/tree/main/skills/let-it-snow`
- **An agent that knows nothing of skills:** put the folder `skills/let-it-snow` into your project and say
  "read SKILL.md in the folder let-it-snow, and do what it says"

</details>

The folders and commands are from each agent's own documentation, as it was in December 2026. The skill itself has only been
tried with Claude Code. If you use it with another agent, please [say how it went](https://github.com/arav7781/let-it-snow/issues).

## What to say to your agent

> Make my site Christmassy.

That is enough. It looks at your app first and takes a picture of it as it is. Then it does the whole thing: the snow, the
winter colours, the switch.

> Let it snow on the landing page, but only there. Put snow on the three plan cards and on the headline.

You can say where, how much and how deep. It leaves the rest alone.

> It is January. Take the decorations down.

One line is changed, and your app looks the way it did before. Say "for good", and the files go too.

## What you get

- **Snow that falls behind the page.** Few flakes, and slow ones. Nothing that is read is ever covered.
- **Snow that lies on things.** It lies in uneven mounds along the top of a card, or on every letter of a headline by itself.
  Flakes that land make it deeper. The pointer brushes it off in a puff of powder, and then it fills in again.
- **A bank of snow** along the foot of the window, which rises as the page is read.
- **Winter colours made from your own.** White snow cannot be seen on a white page, so the ground gets a tint, by day and by
  night. The colour of your brand stays as it is, and a script checks that the words can still be read.
- **A switch** that looks like your other buttons. With it a visitor stops the snow, and that is remembered.
- **One line that says it is winter**, so that changing one line ends it.

What goes into your code is one folder:

| File | |
|---|---|
| `snow.js` | The engine. One ES module, no dependencies, no build step |
| `snow.css` | The colours of the snow, and the few rules that it needs |
| `winter.css` | Written by your agent, for your app: everything that the season changes in how it looks |
| `snow.d.ts`, `react/snow.tsx` | Types, and components for React and Next |

It is yours to read and to change. It loads nothing from other servers, and it sends nothing anywhere.
**[How it works](docs/how-it-works.md)** explains the engine, with pictures.

## Without an agent

Copy [`snow.js`](skills/let-it-snow/assets/snow.js) and [`snow.css`](skills/let-it-snow/assets/snow.css) into the folder of
your page. Then it takes three lines:

```html
<link rel="stylesheet" href="snow.css">
<h1 data-snow="letters">Good evening</h1>
<script type="module">import { letItSnow } from "./snow.js"; letItSnow()</script>
```

`data-snow` marks what the snow lies on. `letters` is for headings. A card or a menu only needs `data-snow`, or
`data-snow="18"` if the snow is to be 18 pixels deep. Three more things to know:

- **Give your visitors a switch.** Put `<button type="button" data-snow-switch>Snow</button>` anywhere on the page. The rest
  happens by itself.
- **Give a white page a tint**, or the snow cannot be seen: `body { background: #e6eff6 }` is a good winter sky.
- **Open the page through a web server**, for example `python3 -m http.server`. Browsers do not run modules from a file on
  your disk.

If something looks wrong, type `document.querySelector(".snow-sky").check()` in the browser's console. It says in plain
words what is the matter and what to do.

### React and Next

Copy the whole folder [`assets`](skills/let-it-snow/assets) into your app, for example as `components/snow`. Leave `react` as a
folder inside it.

```tsx
// app/layout.tsx
import "@/components/snow/snow.css"
import { Snow, SnowToggle } from "@/components/snow/react/snow"

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Snow /> {/* first in <body> */}
        <SnowToggle className="your-button" />
        {children}
      </body>
    </html>
  )
}
```

```tsx
// app/page.tsx
import { SnowCap, SnowOnLetters } from "@/components/snow/react/snow"

export default function Page() {
  return (
    <main>
      <h1>Good evening<SnowOnLetters /></h1>
      <article className="card">One<SnowCap /></article>
      <article className="card">Two<SnowCap seed={2} deep={18} /></article>
    </main>
  )
}
```

Give each one its own `seed`, or they all have the same mounds.

## Options and colours

All of these may be left out: `letItSnow({ amount: 2, bank: false })`.

| Option | If you say nothing | |
|---|---|---|
| `on` | `"[data-snow]"` | What the snow lies on, as a selector |
| `switches` | `"[data-snow-switch]"` | The buttons or checkboxes that stop it and start it |
| `deep` | `13` | How deep it lies, in pixels, unless the element says so itself |
| `amount` | `1` | How much falls: 1 is calm, 2 is a lot |
| `bank` | `true` | The bank along the foot of the window |
| `brush` | `true` | The pointer brushes the snow off |
| `remember` | `"snow"` | The name in localStorage for the visitor's choice. `null` does not keep it |

In React, `amount`, `bank` and `brush` are props of `<Snow>`, and `deep` and `seed` are props of the other two.

The colours are custom properties. Set them again in a stylesheet of your own, for the whole page or for one card. What you
set for the day holds at night as well, so give both.

| Token | Day | Night | |
|---|---|---|---|
| `--snow` | `#ffffff` | `#e6eef7` | Snow that lies on something |
| `--snow-shade` | `#bdd2e2` | `#8ea6c0` | Its shade, along the underside |
| `--snow-flake` | `#ffffff` | `#eef5fc` | What falls |
| `--snow-flake-shadow` | `rgb(70 112 152 / 0.75)` | `transparent` | The soft shadow that shows a flake on a pale page |
| `--snow-bank` | `#f8fbfe` | `#1d2e44` | The bank at the foot of the window |
| `--snow-bank-far` | `#d3e2ed` | `#162438` | The bank behind it |

It is night when the page says so (`.dark`, or `dark` in `data-theme`, `data-mode` or `data-bs-theme`), or when its background
is dark.

## Accessibility and cost

- The falling snow is behind the page, so it never covers a word. It takes no clicks and no focus, screen readers do not hear
  of it, and it is not printed.
- Whoever has asked their system for less motion gets a still picture of snow. Nothing moves.
- Everybody else can stop it with the switch, and it stays off on their next visit.
- Nothing on your page moves to make room for it.

| | |
|---|---|
| Size | 14.5 kB minified and gzipped, and 1 kB of CSS. As it comes, with all its comments, it is 26 kB gzipped |
| Frames | 60 a second, the same as the page without snow |
| Script in a frame | 0.1 ms. On a processor slowed down six times 2 ms |
| Once, at the start | the snow is laid and the letters are read: about half a second on that slowed processor |
| Switched off | nothing at all |

Measured in December 2026 in Chrome 159 on an Apple M5, on a page with snow on its menu, its headline and six cards. It has not
been measured on a real phone yet. How it is kept cheap is in [How it works](docs/how-it-works.md#what-it-costs).

## In January

Say "take the decorations down", and your agent does it. By hand it is one line:

| How it was put in | The line |
|---|---|
| By your agent | Take `data-season="winter"` off `<html>`. In React, set `SEASON` to `"off"` in `snow/season.ts` |
| With the three lines of HTML | Take out the one that calls `letItSnow()` |
| In React, by hand | Set `SEASON` to `"off"`, near the top of `react/snow.tsx` |

Or let the calendar do it. In HTML:

```html
<script type="module">import { inSeason, letItSnow } from "./snow.js"; if (inSeason()) letItSnow()</script>
```

In React, set `SEASON` to `"by date"`. Both snow from 1 December to 6 January. For other days, say which:
`inSeason(new Date(), { from: "11-20", to: "01-10" })`.

To be rid of it for good, delete the folder and the lines that name it. They all have `snow` or `season` in them. Until you do,
the 15 kB of the engine may still be in what your app sends out.

## Questions

**I cannot see the snow.** Type `document.querySelector(".snow-sky").check()` in the browser's console. Mostly it is one of
two things. Something as large as the window has a background and hides the snow: give that background to `<body>` instead. Or
the page is as white as the snow: give it a tint.

**Does it work on a phone?** Yes. It falls and lies there too. A finger does not brush it off, because a finger is scrolling.

**Does it work with my framework?** It is plain JavaScript and CSS, so it goes into anything that makes HTML. It was tried with
plain HTML, and with React 19 on Next.js 15. The instructions for [the others](skills/let-it-snow/references/frameworks.md) are
written but have not been tried.

**In which browsers?** It was tried in Chrome 159 and in WebKit, the engine of Safari. Nobody has tried Firefox yet. It uses
nothing that is not in every browser since August 2023.

**Can I have more of it, or less?** Yes: `amount: 2` is a lot, `amount: 0.5` is a little. Or tell your agent.

**Is it only for Christmas?** No, snow is snow. Ask for "winter" instead of "Christmas", and your agent leaves out the red and
the green.

**Does it follow my visitors around?** No. If somebody uses the switch, their own browser keeps one word, `on` or `off`. That
is all.

**May I use it for a client?** Yes. Keep the line with the licence at the top of `snow.js`.

## Contributing

[CONTRIBUTING.md](CONTRIBUTING.md) says how to run the demo and what a good change looks like. What has changed is in the
[changelog](CHANGELOG.md).

## Licence

[MIT](LICENSE) © 2026 Arav Saxena
