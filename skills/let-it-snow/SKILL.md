---
name: let-it-snow
description: >-
  Puts winter on a web app that already exists: calm snow that falls behind the page and really lies on its cards, its
  menu and the letters of its headline, a winter palette made from the app's own colours for light and dark mode, and a
  switch with which visitors can stop it. For plain HTML, React, Next and other frameworks, with no dependencies. Use it
  whenever somebody wants snow, snowfall or snowflakes on a page, or a Christmas, xmas, holiday, festive, winter or
  seasonal look for a site, shop, app or dashboard: "make my site Christmassy", "let it snow", "decorate the landing page
  for the holidays", "some festive cheer for December", even if they ask only for falling snow and never say theme. Use it
  too to take the decorations down again, to have them come and go by date, and when snow that is there already is hidden,
  cut off, hard to see or too much. It has nothing to do with Snowflake, the database.
license: MIT
metadata:
  version: "1.0.0"
---

# Let it snow

You are about to bring winter to an app that somebody already has. Snow falls behind the page and really lies on things:
along the top of the menu and the cards, on the letters of the headline. Flakes that land make it deeper, the pointer
brushes it off, and a bank at the foot of the window rises as the page is read. Nothing that is read is ever covered.

It is good when it looks as if it had snowed on *this* app: their brand and their layout, in winter light. Restraint does
that. Few flakes, slow ones. Snow on three to eight things. A handful of colours moved, not a new design. When you feel like
adding something, look at a picture first.

**To take the decorations down, or switch them off for a while, go straight to "Taking it down" at the end.** If snow is up
already and something is wrong with it, read `references/trouble.md`.

## What is in this folder

Every path here starts at the folder that this file is in. The commands call it `$SKILL`: put its real path there.

| | |
|---|---|
| `assets/snow.js`, `snow.css`, `snow.d.ts` | The engine, its colours, its types. One ES module: no dependencies, no build step |
| `assets/react/snow.tsx` | `<Snow>`, `<SnowCap>`, `<SnowOnLetters>`, `<SnowToggle>`, for React 18 and later, and Next |
| `scripts/look.mjs` | Takes pictures of the page by day, by night, on a phone and so on, and says what is wrong |
| `scripts/check-contrast.mjs` | Says whether the words can still be read, and which colour would do |
| `references/frameworks.md` | Where everything goes in Next, Vite, Vue, Svelte, Astro, templates on a server. Read it for step 3, unless it is one plain HTML page |
| `references/palette.md` | How the winter colours are made, with an example worked out by day and by night. Read it for step 4 |
| `references/trouble.md` | What goes wrong, how you notice, what to do. Read it when `look.mjs` or a picture tells you something |
| `references/extras.md` | A hat on the logo, a string of lights, snow on drawings. Only if they ask for more than snow; "Christmassy" alone does not |

Both scripts say how they work with `--help`. They need Node and nothing else.

## 1. Look at the app first

Find out these six things. Each of them goes wrong later if it is guessed.

- **What writes `<html>` and `<body>`**, and where the global styles come in. The season and the sky go there.
- **Who paints the ground.** Go from `<html>` inwards and note every element that fills the window and has a background.
  The sky is a canvas at `z-index: -1`: over the background of `<body>`, under everything else. So one
  `<div class="min-h-screen bg-white">` hides all the snow, and most apps have one.
- **How dark mode is switched**: by the system, by a class or an attribute, and on which element. Or that there is none.
  The winter colours have a night half, and it has to hang on the very same thing. If there is no dark mode, do not make one:
  leave out everything that is said about the night below.
- **Where the colours are kept** (custom properties, a Tailwind config, plain rules), and in which notation.
- **What scrolls**: the window, or an element in it. The snow follows either by itself, but an element that scrolls often
  paints a ground as well.
- **What has a clear top edge** with some air over it. That is where snow can lie. Note which of those have
  `overflow: hidden`.

Then run the app and take its picture as it is now. You will lay it beside the last one, and what the console complains
about already is not your doing.

```sh
node $SKILL/scripts/look.mjs http://localhost:3000 --out /tmp/snow/before
```

It needs a Chrome, Edge, Brave or Chromium on the machine, and installs nothing. If it cannot run, or the pages are behind
a sign-in, use the browser tool that you have. A page opened as `file://` will not do: browsers refuse module scripts
there, so serve the folder (`python3 -m http.server`), and tell people who open their page by double-clicking it.

## 2. One line that says it is winter

In January somebody who was not here has to take this down in a minute. So one place decides, and everything hangs on it:
the attribute `data-season="winter"` on `<html>`.

Make one folder for all of it, called `snow`, where the app keeps such things, and copy the engine into it as it is. The app
gets a copy of its own; it cannot link to this skill.

```sh
mkdir -p snow && cp $SKILL/assets/snow.js $SKILL/assets/snow.css snow/    # plain HTML, and everything that is not React
cp -R $SKILL/assets components/snow                                       # React and Next: react/ stays a folder inside it
```

In the same folder you write `winter.css` (step 4), which has everything that the season changes in how the app looks. In the
app's own files you only *add*: the attribute, the stylesheets, the sky, the marks for what snow lies on, and the switch. Do
not edit the app's own rules; overrule them from `winter.css`, under `html[data-season="winter"]`. Then the app without that
attribute is the app that it was, and nobody has to remember what a colour used to be.

## 3. Put it in

**Plain HTML**, and pages from templates:

```html
<html lang="en" data-season="winter"> <!-- the season: without data-season all of the winter is gone -->
<head>
  ...the app's own stylesheets first...
  <link rel="stylesheet" href="snow/snow.css">
  <link rel="stylesheet" href="snow/winter.css">
  <script type="module" src="snow/start.js"></script>
```

```js
// snow/start.js: out of season not even the engine is fetched
if (document.documentElement.dataset.season === "winter") import("./snow.js").then(({ letItSnow }) => letItSnow())
```

`letItSnow()` makes the sky, lies on everything with a `data-snow` attribute, wires up every `data-snow-switch`, and follows
the page as it changes. Its options (`amount`, `deep`, `bank`, `brush`, `remember`) are told at the top of the function.

**React and Next**: use the components, not `letItSnow`. It puts canvases into the page by itself, and if that happens before
React has taken over the server's HTML, the two no longer agree and React throws the page away and draws it again.

```ts
// components/snow/season.ts: a file without "use client", so that the layout, on the server, can read it too
/** The season, in one place. "off" takes all of the winter away. */
export const SEASON = "on" as "on" | "off" | "by date"
```

In `components/snow/react/snow.tsx` add `import { SEASON } from "../season"` to the imports, and take out the line
`const SEASON = ...` together with the comment over it. Then:

```tsx
// app/layout.tsx
import "./globals.css"
import "@/components/snow/snow.css"
import "@/components/snow/winter.css"
import { Snow } from "@/components/snow/react/snow"
import { SEASON } from "@/components/snow/season"

<html lang="en" data-season={SEASON === "on" ? "winter" : undefined}>
  <body>
    <Snow />            {/* first in <body>, outside every wrapper */}
```

Every other framework, and a season that comes and goes by date: `references/frameworks.md`.

## 4. Winter light

White snow cannot be seen on a white page, and most pages are white. So by day the ground gets a tint: deep enough for white
to show on it, pale enough to stay daylight. By night it turns from black to a deep blue. Nearly everything else stays.

Read `references/palette.md` now. It has the numbers, how to make them for this brand, and an example. In short:

- **The ground** is a winter sky: `#e6eff6` by day, `#0e1827` by night. A brand that is itself between blue and violet lends
  it its own hue. Any other hue makes icing of the snow, not winter.
- **Cards** stay white by day and are one step lighter than the ground by night, `#17263a`. If the app's ground was cream or
  sand, that warmth moves to the cards: lit windows in the snow.
- **The brand's colour stays exactly as it is.** People know the app by it. That goes for a first screen in that colour too: it
  hides the snow that falls behind it, and `check()` says so with a `warn`, but snow still lies on its headline.
- **Words** stay too, but check the grey ones and the links. The commonest grey, `#6b7280`, was made for white: it has a
  contrast of 4.8 there and 4.1 on the winter ground, and 4.5 is what words need.
- **Evergreen `#17563f` and berry `#b3262e`** are for small accents, and only if they said Christmas. For "winter", "holidays"
  or "the season" leave them out. Never put them where red and green mean something: errors, deletions, up and down.

`winter.css` then looks like this, with the names that this app uses for its colours:

```css
/* Winter. Everything the season changes in how this app looks. It all hangs on data-season="winter" on <html>. */

/* The ground is painted by <body> and by nothing else, or the snow falls behind it, out of sight. */
html[data-season="winter"] { background: none; }
html[data-season="winter"] body { background: var(--bg); }
html[data-season="winter"] [data-season-clear] { background: transparent; }

html[data-season="winter"] { --bg: #e6eff6; --line: #cfdde8; --muted: #556576; --link: #b83c09; }
html[data-season="winter"].dark { --bg: #0e1827; --card: #17263a; --line: #30455e; --muted: #9ca3af; --link: #fb923c; }

html:not([data-season="winter"]) [data-snow-switch] { display: none; }
button[data-snow-switch]:not([aria-pressed], [aria-checked]) { visibility: hidden; } /* no engine, nothing to switch */
```

The first two rules are for an app whose `<html>` has a background, or whose `<body>` has none: leave out what is so already.
The last two are for HTML. In React there is no switch out of season.

Put `data-season-clear` on every element from step 1 that paints a ground between `<body>` and the content. Write the second
half with the app's *own* way of saying dark in the place of `.dark`, and repeat in it every colour that you set by day: the
season's rule is stronger than the app's own `.dark { }`, so what is not repeated stays daylight at night. That goes for the
snow's own colours (`--snow-shade` and the others) as well, if you change them.

Then prove it. List every colour that has words in it, and every ground that it stands on:

```sh
node $SKILL/scripts/check-contrast.mjs /tmp/snow/palette.json     # --help shows how the file is written
```

## 5. Choose what it lies on

Three to eight things. Snow is what makes them special, so it cannot be on everything.

- **The headline**, on its letters: one heading, 28px or larger, best from 48px.
- **The menu**, if it floats with some air over it. One that is flush with the top of the window has no sky above it: the
  snow would be out of sight. Leave it bare.
- **The main cards**, a row of three or four. Not every row of a list. If the visitor can filter or sort them, mark all of that
  grid, or cards with and without snow end up side by side. It counts as one thing. And if the row breaks on a narrower
  window, one card with snow is left over in the second row. Hide its snow there, in `winter.css`:
  `@media (max-width: 1023px) { .plans > :nth-child(3) > .snow-cap { display: none; } }`.
- **One large thing** near the end: the panel with the call to action, the footer's box. Or the main button.

Not on what people type into, tables that they read down, small tags, or bars of a chart: there the height is the data.

| | HTML | React |
|---|---|---|
| on a box | `data-snow` | `<SnowCap seed={1} />` as a direct child of the box |
| how deep, in pixels | `data-snow="9"` | `<SnowCap deep={9} seed={2} />` |
| on the letters | `data-snow="letters"` on the heading | `<SnowOnLetters />` inside the heading, last |

8 to 10 is right for a bar or a button, 13 (what it is if you say nothing) for a card, 18 to 22 for something large. In React
give each its own `seed`, or they all have the same mounds.

**Things that clip.** `data-snow` finds a way around `overflow: hidden` by itself. In React the canvas is a child of the box and
would be cut off, so put box and snow side by side in a wrapper that does not clip:

```tsx
<div className="relative rounded-xl">            {/* the corners of the card, so that the snow follows them */}
  <article className="overflow-hidden rounded-xl">...</article>
  <SnowCap seed={3} />
</div>
```

## 6. The switch

Some people cannot read while something moves behind the words, so there is always a button that stops the snow. What they
choose is remembered. (Whoever has asked their system for less motion gets a still picture by itself.)

Make it one of the app's own buttons: its class, its size, its icon set, beside the theme button or in the footer. Not a
floating widget of its own. An app without icon buttons gets the word: a plain "Snow" among the links of the footer. If the
menu folds away on a phone, the switch goes in there with the rest. The same if the bar has no room left: something in it would
be cut short. There may be two switches, one in the bar for wide windows and one in the menu for narrow ones; they
agree with each other.

```html
<button type="button" class="the app's own icon button" data-snow-switch aria-label="Snow">
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2v20M3.3 7l17.4 10M20.7 7 3.3 17M9 4l3 3 3-3M9 20l3-3 3 3M3.6 11.2 7.7 10 6.6 5.9M20.4 12.8 16.3 14l1.1 4.1M20.4 11.2 16.3 10l1.1-4.1M3.6 12.8 7.7 14l-1.1 4.1"/></svg>
</button>
```

`aria-pressed` is kept right for you, so style that: `[data-snow-switch][aria-pressed="true"] { ... }`. In React it is
`<SnowToggle className="..." />`, with the same flake in it unless you give it another icon.

## 7. Look at it

```sh
node $SKILL/scripts/look.mjs http://localhost:3000 --out /tmp/snow/after     # add the other pages that you touched
```

It runs the snow's own `check()` by day, by night, on a tablet and on a phone, and tells you in plain words what is wrong: the sky is
hidden and by which element, snow is cut off, words slide over the menu, there is no switch. An `ERROR` has to go. A `warn` is
yours to judge. By hand, in the console of any page: `document.querySelector(".snow-sky").check()`.

Then open every picture. `check()` sees what is wrong, not what is ugly. Ask yourself:

1. By day, can you see the flakes at all, and the snow on the cards?
2. Does the snow sit on the edges and the letters, and are all the words as easy to read as before?
3. Beside the picture from step 1, is it still their app?
4. By night, is it blue and calm, with the shade showing under the snow? Is anything still daylight?
5. On the phone, does anything stick out at the side, or lack the room that it had? On the tablet, is any card with snow left
   over in a row by itself?
6. In `off.png`, is the snow gone and the page whole?

Mend it, and look again.

## 8. Tell them

In a few sentences: what you put on and what it lies on; the one line that takes it down in January; where visitors stop the
snow; what you could not try. Give them the pictures of day and night. If the app has a README, add two lines to it: that it is
dressed for winter, and which line ends that. Whoever is there in January may not have read this.

## Taking it down

**For now, or until next year.** Change the one line: take `data-season` off `<html>`, or set `SEASON` to `"off"`. All the rest is
asleep then, and next December it is one line again. Unless they say that everything has to go, do this, and offer the rest.

**For good.** Everything that was added has `snow` or `season` in its name:

```sh
grep -rnEi 'snow|season' --exclude-dir={node_modules,.git,.next,dist,build} .
```

Take out those lines, the wrappers that were only there for snow, and the folder. Do not bring back an old version of a whole
file: other things in it have changed since the snow went up. Read what the search finds before you delete it, for an app
may have a season or a snowflake of its own.

Both ways, look once more (`look.mjs`; it says "the season is off") and compare with the app as it was before, if there is a picture or a commit of that.
