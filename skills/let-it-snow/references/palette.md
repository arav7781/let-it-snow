# Winter light: how the palette is made

The palette is what makes a theme of it, and not a sticker. In winter the light comes from the sky and from the snow. So
everything neutral takes on a little of the sky, and everything that has a colour of its own keeps it, and looks warmer for
it. That is all there is to do: **move the neutral colours, leave the others alone.**

1. [Find the hue](#1-find-the-hue)
2. [Move the neutral colours](#2-move-the-neutral-colours)
3. [Leave the rest](#3-leave-the-rest)
4. [Prove it](#4-prove-it)
5. [An example, by day and by night](#5-an-example-by-day-and-by-night)
6. [Write it the way the app writes its colours](#6-write-it-the-way-the-app-writes-its-colours)
7. [If they said Christmas](#7-if-they-said-christmas)
8. [Grounds that are not white or black](#8-grounds-that-are-not-white-or-black)

The numbers are in OKLCH, because there "as light as" means what it says: L is how light a colour is, C how colourful, H which
hue. Every browser since 2023 reads `oklch()`, and `check-contrast.mjs` turns it into every other notation.

## 1. Find the hue

```sh
node $SKILL/scripts/check-contrast.mjs "#c2410c"      # the brand's colour, in every notation: ... oklch(0.553 0.174 38.4)
```

The last number is the hue. **From 241 to 300** (blue, indigo, violet) the brand's hue is a winter sky already: use it, by day
and by night. **Anything else** (orange, red, pink, yellow, green, teal, grey): use the sky's own, 241 by day and 256 by night. A
warm brand is at its best there, like a lit window in the snow.

This is not a matter of taste. Snow in the shade shows the colour of the sky. Shaded with pink or cream it looks like icing,
and on a mint ground like a pharmacy.

## 2. Move the neutral colours

H is the hue from step 1. The hex values are for the sky's own hue, and can be used as they stand.

| What | By day: L, C | | By night: L, C | |
|---|---|---|---|---|
| the ground of the page | .945 .013 | `#e6eff6` | .21 .033 | `#0e1827` |
| a second ground: a band, the head of a table, a row that is pointed at | .92 .018 | `#dbe7f0` | .24 .040 | `#122032` |
| cards, menus, what floats | white stays | `#ffffff` | .265 .043 | `#17263a` |
| lines and borders | .89 .021 | `#cfdde8` | .38 .050 | `#30455e` |
| the main words | stay | | stay | |
| quiet words: captions, hints, placeholders | .50 .034 | `#556576` | .69 .035 | `#8b9db0` |
| `--snow` | white | `#ffffff` | .946 .015 | `#e6eef7` |
| `--snow-shade`, its underside | .853 .032 | `#bdd2e2` | .716 .047 | `#8ea6c0` |
| `--snow-flake`, what falls | white | `#ffffff` | .968 .012 | `#eef5fc` |
| `--snow-flake-shadow` | .532 .079, 75% | `rgb(70 112 152 / 0.75)` | none | `transparent` |
| `--snow-bank`, at the foot of the window | .987 .005 | `#f8fbfe` | .297 .046 | `#1d2e44` |
| `--snow-bank-far`, behind that | .905 .022 | `#d3e2ed` | .258 .043 | `#162438` |

- **The ground is the one that matters.** Lighter than .95 and white cannot be told from it any more. Darker than .92 and the day
  turns grey.
- **The six `--snow` colours** are in `snow.css` already, for the sky's hue: leave them out of `winter.css`. With a hue of the
  brand's, set all six with that hue, by day and again by night.
- **By night the snow is not white.** Pure white glares there, and white words could not be told from it.
- A grey that is light enough by night already can stay as it is.

## 3. Leave the rest

- **The brand's colour, its buttons, the logo, pictures.** If the brand's colour is also used for words, and those no longer stand
  out on the ground, darken the *words* a little and leave the buttons alone.
- **Colours that mean something**: errors, warnings, success, the lines in a chart, labels of a state. They have to stand out
  as before, so put the words among them in the list for the script. A neutral one, such as a grey "Draft", is only a step
  away from the card that it lies on. If you move the card, move it by the same step, or it sinks into it.
- **The main words.** Near black is right in winter too.

## 4. Prove it

Write a small file, outside the repository, with the colours as they will be, and the pairs. Take every colour that has words
in it, on every ground that it stands on. Three pairs are easily forgotten:

- quiet words and links **on `--snow-bank-far`**: at the end of the page the bank rises behind the footer, and its words stand on it;
- the words **on the brand's colour**, if you touched either;
- `"snow on ground snow"` and `"shade on card shade"`: can the snow be seen, falling and lying?

```sh
node $SKILL/scripts/check-contrast.mjs /tmp/snow/palette.json
```

It prints a table and, for a pair that is too weak, the nearest colour of the same hue that would do. It ends with 1 while
there is one.

## 5. An example, by day and by night

A bicycle workshop: a white page, neutral greys, and one orange, `#c2410c`. By night it was black. Its orange has the hue 38, so
the ground gets the sky's.

| | was, by day | in winter | was, by night | in winter |
|---|---|---|---|---|
| ground | `#ffffff` | `#e6eff6` | `#121212` | `#0e1827` |
| card | `#ffffff` | stays | `#1d1d1d` | `#17263a` |
| line | `#e5e7eb` | `#cfdde8` | `#333333` | `#30455e` |
| main words | `#1f2937` | stay | `#f3f4f6` | stay |
| quiet words | `#6b7280` | `#556576` | `#9ca3af` | stay |
| brand (buttons, white words on it) | `#c2410c` | stays | `#c2410c` | stays |
| links, in the brand's colour | `#c2410c` | `#b03a08` | `#fb923c` | stay |

Why the quiet words and the links? With nothing but the ground changed, the script said:

```
  muted on ground     #6b7280 on #e6eff6    4.15   needs 4.5    TOO LOW   muted could be #656c7a
  link on ground      #c2410c on #e6eff6    4.44   needs 4.5    TOO LOW   link could be #c1400a
```

Both were fine on white (4.83 and 5.17). What the script offers only just passes on the ground; the words in the footer stand on
the far bank, which is darker, so both went a step further. The file:

```json
{
  "day": {
    "ground": "#e6eff6", "card": "#ffffff", "ink": "#1f2937", "muted": "#556576", "link": "#b03a08", "brand": "#c2410c",
    "on-brand": "#ffffff", "snow": "#ffffff", "shade": "#bdd2e2", "bank-far": "#d3e2ed"
  },
  "night": {
    "ground": "#0e1827", "card": "#17263a", "ink": "#f3f4f6", "muted": "#9ca3af", "link": "#fb923c", "brand": "#c2410c",
    "on-brand": "#ffffff", "snow": "#e6eef7", "shade": "#8ea6c0", "bank-far": "#162438"
  },
  "pairs": [
    "ink on ground", "ink on card", "muted on ground", "muted on card", "muted on bank-far", "link on ground", "link on bank-far",
    "on-brand on brand", "snow on ground snow", "shade on card shade"
  ]
}
```

And what the script said to that:

```
day
  ink on ground       #1f2937 on #e6eff6   12.61   needs 4.5    ok
  ink on card         #1f2937 on #ffffff   14.67   needs 4.5    ok
  muted on ground     #556576 on #e6eff6    5.14   needs 4.5    ok
  muted on card       #556576 on #ffffff    5.98   needs 4.5    ok
  muted on bank-far   #556576 on #d3e2ed    4.52   needs 4.5    ok
  link on ground      #b03a08 on #e6eff6    5.22   needs 4.5    ok
  link on bank-far    #b03a08 on #d3e2ed    4.59   needs 4.5    ok
  on-brand on brand   #ffffff on #c2410c    5.17   needs 4.5    ok
  snow on ground      #ffffff on #e6eff6    1.16   needs 1.15   ok
  shade on card       #bdd2e2 on #ffffff    1.55   needs 1.4    ok

night
  ink on ground       #f3f4f6 on #0e1827   16.19   needs 4.5    ok
  ink on card         #f3f4f6 on #17263a   13.88   needs 4.5    ok
  muted on ground     #9ca3af on #0e1827    7.01   needs 4.5    ok
  muted on card       #9ca3af on #17263a    6.01   needs 4.5    ok
  muted on bank-far   #9ca3af on #162438    6.15   needs 4.5    ok
  link on ground      #fb923c on #0e1827    7.87   needs 4.5    ok
  link on bank-far    #fb923c on #162438    6.90   needs 4.5    ok
  on-brand on brand   #ffffff on #c2410c    5.17   needs 4.5    ok
  snow on ground      #e6eef7 on #0e1827   15.21   needs 1.15   ok
  shade on card       #8ea6c0 on #17263a    6.08   needs 1.4    ok

All 20 pairs will do.
```

`winter.css`, for an app that says dark with `class="dark"` on `<html>`:

```css
html[data-season="winter"] { --bg: #e6eff6; --line: #cfdde8; --muted: #556576; --link: #b03a08; }
html[data-season="winter"].dark { --bg: #0e1827; --card: #17263a; --line: #30455e; --muted: #9ca3af; --link: #fb923c; }
```

`--muted` and `--link` are what they always were by night, and still they are in the second line. The first line would hold at
night as well otherwise, because it is stronger than the app's own `.dark { }`.

## 6. Write it the way the app writes its colours

- **Custom properties**: as above. If the app sets them on another element than `<html>`, set yours on the same one: a value on
  `<body class="dark">` beats anything that comes down from `<html>`, so there it is `html[data-season="winter"] body.dark { }`.
- **Bare numbers, `--background: 0 0% 100%`** (shadcn/ui, Tailwind): take what the script prints inside `hsl( )`, without the word
  and the brackets: `--background: 206.3 47.1% 93.3%`. If the app writes `230 239 246`, take the inside of `rgb( )`.
- **Tailwind 4**: every colour is a custom property (`--color-gray-500`). Set those you need, outside any `@layer`, or the
  theme's own are stronger.
- **Tailwind 3 without custom properties**, with `text-gray-500` in a hundred places: leave the classes, and overrule the two or
  three that matter. Say that it is for the day, or it would beat the app's own `dark:text-gray-400` at night too:
  `html[data-season="winter"]:not(.dark) .text-gray-500 { color: #556576; }`
- **The system decides** (`prefers-color-scheme`): put the night half into the same media query. If the app has a button as well,
  copy its own selectors and put `html[data-season="winter"]` in front of them.
- **Sass variables** are gone by the time the page is there. Overrule the rules that used them, by their selectors.
- **A theme in JavaScript** (MUI, Chakra, styled-components): put the winter values where the theme is made, and let the same
  switch choose them: `background: { default: SEASON === "off" ? "#fafafa" : "#e6eff6" }`.

## 7. If they said Christmas

Two or three small things may be in the colours of Christmas: a badge, the dot of the page one is on, a line under a heading. One of
them leads, the other is a dot of it. Deep ones, never plain red and plain green.

| | as a ground for white words, by day and by night | as words or icons, by day | by night |
|---|---|---|---|
| evergreen | `#17563f` | `#17563f` | `#86d6b0` |
| berry | `#b3262e` | `#a81f28` | `#ff9d97` |
| brass, for candle light | `#8f610b` | `#7d5307` | `#ecc46a` |

If the brand is red or green already, it is one of the two, and you only add the other. Never use them where red and green
mean something. A berry badge beside a list of errors is one more error, and in a table of money it is a loss.

## 8. Grounds that are not white or black

- **Cream, sand, a warm grey.** Turn it round: the ground becomes the winter sky, and the cards get the cream (`#fffaf2`). That looks
  like lit windows, and the app keeps its warmth. If they want the ground to stay cream, keep its hue and bring its L down to .945, so
  that white shows on it, and leave the snow's colours blue as they are.
- **Always dark.** Only the right half of the table counts, and no `.dark` is needed. A ground of pure black (`#000`) may stay.
- **A picture or a gradient.** Leave it, if white shows on it. It has to be on `<body>`; `trouble.md` says what to do if it is not.
- **It has to stay white**, because the brand says so. Then the snow gets a colour instead of the ground, a pale blue one, and
  only by day: `html[data-season="winter"]:not(.dark) { --snow: #dbe8f2; --snow-shade: #a9c3d8; --snow-flake: #bcd3e4;
  --snow-flake-shadow: transparent; --snow-bank: #eaf2f8; --snow-bank-far: #dbe7f0; }`. It is quieter than snow on a winter sky, but it can be
  seen, and it is their page.
