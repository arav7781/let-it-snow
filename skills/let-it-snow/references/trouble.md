# What goes wrong

Start with `look.mjs`, or in the console of the page:

```js
document.querySelector(".snow-sky").check()
```

It names the element and says what to do. Below is the same in more words, for when the short answer is not enough. If there is
no `.snow-sky` at all, begin with [Nothing happens](#nothing-happens).

- [Nothing happens](#nothing-happens)
- [Snow lies on things, but none falls](#snow-lies-on-things-but-none-falls)
- [The snow can hardly be seen](#the-snow-can-hardly-be-seen)
- [The snow on something is cut off, or missing](#the-snow-on-something-is-cut-off-or-missing)
- [Words slide over the menu when the page is scrolled](#words-slide-over-the-menu-when-the-page-is-scrolled)
- [React says that the page does not match, or the page flashes](#react-says-that-the-page-does-not-match-or-the-page-flashes)
- [The page can be scrolled sideways](#the-page-can-be-scrolled-sideways)
- [At night something is still daylight](#at-night-something-is-still-daylight)
- [It is too much, or too slow](#it-is-too-much-or-too-slow)

## Nothing happens

Go through these in this order.

1. **Is it winter?** `document.documentElement.dataset.season` has to say `"winter"`. In React, `SEASON` has to be `"on"`.
2. **Was it switched off?** `localStorage.snow` is `"off"` if somebody pressed the switch in this browser. You may have, while you
   tried it. `localStorage.removeItem("snow")`, and load the page again.
3. **Is the module there?** Look at the network panel. A 404 is a wrong path: `import` in a module goes from the module, not from
   the page. If the page was opened as `file://`, the console says that the script was blocked: serve the folder.
4. **Does the system ask for less motion?** Then there is a picture of snow, and it does not move. That is as it should be.

## Snow lies on things, but none falls

Something paints a background over the sky. The sky lies at `z-index: -1`, over the background of `<body>` and under all the rest.

- **A wrapper as large as the window** (`<div class="min-h-screen bg-white">`, `#root`, `main`). Put `data-season-clear` on it and let
  `winter.css` make it transparent. Its colour goes to `<body>`.
- **`<html>` and `<body>` both have a background.** Then that of `<body>` is no longer the ground of the page, and lies over the sky.
  `html[data-season="winter"] { background: none; }`.
- **A picture or a gradient on a wrapper.** Move it to `<body>` in `winter.css`, with `background-attachment: fixed` if it was as large
  as the window. If white does not show on it, leave it where it is and let the snow only lie on things.
- **The sky is not in `<body>` itself.** An element with a `transform`, a `filter` or `contain` holds everything that is `fixed` inside
  itself. In React put `<Snow />` first in `<body>`, outside of every wrapper and every animated page transition.

Bands of another colour that run over the whole width are fine. It snows between them. If they are more than half of the page,
let one or two of them be transparent.

**A first screen in the brand's colour** is such a band, only it is the first thing that people see. `check()` gives a `warn`. There are
two good answers. Leave it, and let the snow lie on its headline and its button. Or, if there is a drawing in it that does without
that ground, make it transparent and look: is it still their page? Do not give its colour to `<body>`.

## The snow can hardly be seen

White on white. The ground needs its tint: step 4 of `SKILL.md`. If the owner will not have the ground touched, make the snow a
little darker instead, and look at it: `--snow-shade: #a9c2d6; --snow-flake-shadow: rgb(50 90 130 / 0.85)`.

On a white card, on a white page, the snow has only its shade to be seen by. That is little, but it can be enough for a menu.

## The snow on something is cut off, or missing

- **`overflow: hidden`, `clip` or `auto`**, on the thing or on something round it. With `data-snow` the engine goes round what clips by
  itself, so if it still says so, there is no room over the row: give the box that clips some `padding-top`. In React, put box and
  `<SnowCap />` side by side in a wrapper that does not clip.
- **A carousel or a scrolling row** clips at the top as well as at the sides. Padding at the top, and the same as negative margin.
- **It is at the very top of the window.** There is no sky over it. Leave it bare, or let the menu float 10px lower.
- **It has no size yet**: it is hidden, or in a tab that is closed. The snow comes when it does.
- **Letters under 28px** are too small for it. Letters with a gradient or a picture in them (`background-clip: text`) are fine.
- **Letters stay bare in one browser only.** Some browsers put noise into what a canvas gives back, against tracking. The engine sees
  it and leaves the letters alone. There is nothing to mend.

## Words slide over the menu when the page is scrolled

The snow on a card has to lie over the card, so it has a place in the stack. A menu that sticks to the top without a `z-index` of its
own comes under it. Give the menu one, in `winter.css`: `z-index: 10`, or more if the app counts higher.

## React says that the page does not match, or the page flashes

`letItSnow()` ran in a React app before React had taken over the page. Use `<Snow />`, `<SnowCap />` and `<SnowOnLetters />`, and take
the call out. If `SEASON` is `"by date"`, nobody may ask for the date while the page is being made on the server:
[frameworks.md](frameworks.md#a-season-that-comes-and-goes-by-date).

## The page can be scrolled sideways

Snow hangs a few pixels over both ends of its thing. If that thing goes up to the edge of the window, those pixels make the page
wider. `html[data-season="winter"] body { overflow-x: clip; }`. Not `hidden`: that makes a scrolling box of `<body>`, and a sticky menu
no longer sticks.

## At night something is still daylight

`html[data-season="winter"]` is a stronger selector than the app's own `.dark`. So a colour that you set by day holds at night too,
until you set it again in the night half. Put the two lists side by side: each name in the first has to be in the second.

If the app has only the system's dark mode, the night half goes into `@media (prefers-color-scheme: dark)`.

## It is too much, or too slow

- **Too much to look at**: first take snow off things, then take down `deep`, and only then `amount`. Three things with snow look
  better than ten.
- **Slow**: the engine draws more coarsely by itself on a machine that cannot keep up. If it is slow all the same, something else on
  the page paints everything again with every frame. Mostly it is a large `backdrop-filter: blur()` over the snow, as many menus
  have. In `winter.css` give such a menu a solid ground and `backdrop-filter: none`.
