# More Christmas

For when they ask for more than snow. Take one of these, seldom two, and never all. Each hangs on `data-season="winter"` like the
rest, so it goes in January with the same line. The first three were tried in Chrome, by day and by night. The last is advice.

- [A hat on the logo](#a-hat-on-the-logo)
- [A string of lights](#a-string-of-lights)
- [Snow on a drawing](#snow-on-a-drawing)
- [Things that are better left out](#things-that-are-better-left-out)

The two scripts below are loaded where the engine is: in `snow/start.js`, inside its `if`, so that nothing runs out of season
(`import("./lights.js")`). In React, call them in an effect of a component that is only there in season.

Ask before you put a hat on a logo that is not theirs, or on the photograph of a person.

## A hat on the logo

It sits on the upper right corner of the logo, and is hidden out of season. Put this next to the logo's picture, in the element that
is as large as the logo, and give that element the class `season-hat-on`.

```html
<span class="logo season-hat-on">N
  <svg class="season-hat" viewBox="0 0 64 48" aria-hidden="true">
    <path d="M10 36C13 17 26 5 41 7c9 1.2 14 8 13 17l-7-1c0-3-1-5-3-6 3 6 4 12 4 19z" fill="#c22f36"/>
    <path d="M34 8.5c6 5 10 14 10.5 27.5H48c0-7-1-13-4-19 2 1 3 3 3 6l7 1c1-9-4-15.8-13-17-2.5-.3-4.8-.1-7 0z" fill="#98202b"/>
    <rect x="5" y="33" width="48" height="11" rx="5.5" fill="#fff"/>
    <path d="M6 40.5c2 2.2 4 3.5 7 3.5h34c3 0 5-1.5 6-4-14 2.2-33 2.6-47 .5z" fill="#cfdde8"/>
    <circle cx="51" cy="25" r="6.5" fill="#fff"/>
    <path d="M45.5 28.5a6.5 6.5 0 0 0 12-2c-3.5 2.8-8 3.3-12 2z" fill="#cfdde8"/>
  </svg>
</span>
```

```css
.season-hat { display: none; }
html[data-season="winter"] .season-hat-on { position: relative; }
html[data-season="winter"] .season-hat { display: block; position: absolute; width: 78%; right: -24%; top: -36%; transform: rotate(16deg); pointer-events: none; }
```

On a round logo move it further in: `right: -12%; top: -34%`. The logo must not clip (`overflow: hidden`): if it does, the hat goes
into the element round it.

## A string of lights

Under the menu, in swags. By night the bulbs glow, and get brighter and darker very slowly. They do not blink: blinking is what people
switch off.

```html
<nav style="position: relative">... <div class="season-lights" aria-hidden="true"></div></nav>
```

```css
.season-lights { display: none; }
html[data-season="winter"] .season-lights { display: block; position: absolute; left: 0; top: 100%; width: 100%; height: 34px; pointer-events: none; color: #6b7f92; }
.season-lights svg { position: absolute; width: 100%; height: 34px; overflow: visible; }
.season-lights i { position: absolute; top: calc(4px + 14px * var(--sag)); left: calc(100% * var(--at)); width: 7px; height: 11px; margin-left: -3.5px; border-radius: 45% 45% 50% 50%; background: var(--bulb); }
html[data-season="winter"].dark .season-lights i { box-shadow: 0 0 12px 2px var(--bulb); }
@media (prefers-reduced-motion: no-preference) {
  html[data-season="winter"].dark .season-lights i { animation: season-glow 3.2s ease-in-out infinite alternate; animation-delay: calc(-1.7s * var(--n)); }
}
@keyframes season-glow { from { filter: brightness(0.72); } }
```

```js
// snow/lights.js: a bulb about every 56 pixels, five to a swag
const COLOURS = ["#f6b73c", "#d8343c", "#3f9f5a", "#4a94d8"]
for (const host of document.querySelectorAll(".season-lights")) {
  const n = Math.max(4, Math.round(host.parentElement.offsetWidth / 56))
  const swags = Math.max(2, Math.round(n / 5))
  const sag = (t) => 4 * ((t * swags) % 1) * (1 - ((t * swags) % 1))
  let line = ""
  for (let i = 0; i <= 200; i++) line += `${i ? "L" : "M"}${i / 2} ${1 + 14 * sag(i / 200)}`
  const bulbs = Array.from({ length: n }, (_, i) => {
    const t = (i + 0.5) / n
    return `<i style="--at:${t};--sag:${sag(t).toFixed(3)};--n:${i};--bulb:${COLOURS[i % 4]}"></i>`
  })
  host.innerHTML = `<svg viewBox="0 0 100 34" preserveAspectRatio="none"><path d="${line}" fill="none" stroke="currentColor" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg>${bulbs.join("")}`
}
```

Use the brand's colour and one warm white in `COLOURS` if red and green are too much. For a menu with a page right under it, leave
34px of room. Put `.dark` as the app says it. In React, make the bulbs in a component, with a fixed number of them (12 on a phone, 24
otherwise), since the server does not know how wide the menu is. If the app has a strict Content-Security-Policy, set the custom
properties with `style.setProperty` and not in the markup.

## Snow on a drawing

Diagrams, illustrations and icons in SVG can have snow that is part of the drawing, on every box in it. It does not melt and nothing
lands on it, but it scales with the picture.

```js
// snow/drawings.js: snow on the boxes of an SVG with data-season-drawing on it
for (const drawing of document.querySelectorAll("[data-season-drawing]"))
  for (const [seed, box] of [...drawing.querySelectorAll("rect")].entries()) {
    const { x, y, width } = box.getBBox()
    const n = Math.max(3, Math.round(width / 22))
    const wave = (i, k) => { const s = Math.sin(i * 12.9 + seed * 78.2 + k * 37.7) * 43758.5; return s - Math.floor(s) }
    const at = (i) => x + 2 + ((width - 4) * i) / n
    const mounds = Array.from({ length: n }, (_, i) => `Q${at(i + 0.5)} ${y - 3 - 5 * (0.5 + wave(i, 1))} ${at(i + 1)} ${y - 3 - 1.8 * wave(i + 1, 2)}`)
    const lobes = (d) => Array.from({ length: n }, (_, i) => `Q${at(n - i - 0.5)} ${y + d + 5 * wave(i, 5)} ${at(n - i - 1)} ${y + 2}`)
    for (const [d, fill] of [[3, "var(--snow)"], [7, "var(--snow-shade)"]]) { // the second goes in under the first
      const snow = document.createElementNS("http://www.w3.org/2000/svg", "path")
      snow.setAttribute("d", `M${at(0)} ${y + 2}${mounds.join("")}L${at(n)} ${y + 2}${lobes(d).join("")}Z`)
      snow.setAttribute("style", `fill: ${fill}; pointer-events: none`)
      box.after(snow)
    }
  }
```

- The numbers 22, 5 and 7 are in the units of the drawing. Make them larger if its `viewBox` is much wider than it is on the page.
- On a white card only the shade can be seen. Give the drawing a tint behind it.
- Take out the boxes that are not things (backgrounds, frames, labels), or it snows on the paper.
- In isometric drawings snow lies on the whole of the top face: fill that face with `--snow` and hang the lobes from its two front
  edges.

## Things that are better left out

Music. Anything that follows the pointer. A countdown. Snow in front of the words. A Christmas font on the headline. Emoji in the
menu. Red and green on every button. Each of them is fun for a minute, and people come back to a site for a month.
