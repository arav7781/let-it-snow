# How it works

All of it is one file, [`snow.js`](../skills/let-it-snow/assets/snow.js): an ES module of about 1,700 lines, comments
included, that uses nothing but the browser. This page tells the ideas behind it, in the order of the file. You do not need
any of this to use the snow.

- [Where the snow is, and why it is behind the page](#where-the-snow-is-and-why-it-is-behind-the-page)
- [A depth for every column](#a-depth-for-every-column)
- [How a flake finds what to land on](#how-a-flake-finds-what-to-land-on)
- [How the letters are read](#how-the-letters-are-read)
- [Day and night](#day-and-night)
- [What it costs](#what-it-costs)
- [It checks itself](#it-checks-itself)

## Where the snow is, and why it is behind the page

```text
  nearest to you

    .snow-cap    a small canvas in each thing that has snow on it, over its top edge
    your page    words, cards, buttons
    .snow-sky    one canvas as large as the window: what falls, and the bank at the foot
    the ground   the background of <body>

  furthest away
```

What falls is behind the page, on a canvas with `position: fixed` and `z-index: -1`, the first thing in `<body>`. The
background of `<body>` is further back still, because a browser paints it as the ground of the whole page. So the snow falls
between the ground and everything that stands on it, and the rest of the page does not have to change for it.

That is the main decision in here. A flake that crosses a line of text is one that you have to read around. Behind the page
it can never cover a word or catch a click, and you can leave it on all day.

It has one weak spot. An element that fills the window and has a background of its own, `<div class="min-h-screen bg-white">`
for instance, stands in front of the snow and hides all of it. Many apps have one. [`check()`](#it-checks-itself) finds it
and tells you its name. The cure is to give that background to `<body>`.

The snow that lies on a card is not on the big canvas. Each thing has a small canvas of its own, as a child, that hangs over
its top edge. So it scrolls with the card by itself, and cannot lag behind it. Some things cannot have children (a picture, a
text field), and some cut off what hangs over their edge (`overflow: hidden`). For those the canvas goes into the nearest
element around them that does not cut it off, is laid over the thing, and is moved whenever the thing has moved.

## A depth for every column

Snow on an edge is a row of numbers. The edge is cut into columns, three pixels wide on a card, and every column has a depth.
Whatever the snow does is something that is done to these numbers.

<img alt="Three moments of the same snow. On the left the depth of every column, on the right the snow that is drawn from it. First flakes land and make seven columns deeper. Then the pointer goes through and leaves a gap. Eight seconds later the gap is half full again." src="drift.svg" width="100%">

- **It lies.** Every column has a depth that it cannot go over. That comes from two smooth waves of noise, a broad one and a
  small one on it, and makes the mounds and the hollows. They are the same every time you open the page. To begin with there
  is four fifths of that. Where the edge is too steep, on a round corner, there is none.
- **A flake lands.** The column that it hits gets deeper, and so do three on either side, less and less. If the column has no
  more room, the flake is not caught and falls past. That is why a card is never buried.
- **It slumps.** Snow does not stand steeper than about 49 degrees. Where one column rises too far above the next, half of
  what is too much slides over. At the end of an edge nothing holds it, so there it rounds off.
- **It is brushed off.** The pointer takes all of the snow close to it and less of what is further away. What came off flies up
  as a puff of powder, in the direction in which the pointer was going.
- **It fills in again.** About three times a second every column gets back 3% of what it lacks. Half is back after eight
  seconds, nearly all of it after forty.
- **It melts** when the visitor stops the snow. That takes less than a second.

The drawing is simple. The tops of the columns are joined to a soft line. The underside hangs over the edge in rounded lobes,
made from the same kind of noise. This shape is filled twice with a flat colour: first with the shade, then with the lit snow,
a little higher and never outside the shape. What is left to see of the shade is the rim along the bottom. There is no blur,
no gradient and no picture file, which is why it looks drawn, and why it is cheap.

## How a flake finds what to land on

There is no physics engine. Once in every frame, each thing that has snow on it and is in view is asked where it is
(`getBoundingClientRect`). Then every flake moves from one height to one a little lower. If there is a thing under it, the
engine looks up the height of the snow in that one column. If that is between the two heights, the flake has landed: the column
gets deeper, and the flake starts again above the window.

Asking about the whole step, and not only about where the flake is now, means that none can jump through the snow when a frame
comes late.

That is cheap, because there are few flakes. There is one to every 12,500 square pixels of the window, never fewer than 26 and
never more than 150, times `amount`. A window of 1440 by 900 has 104, a phone has 26. About a third of them are far off, small
and slow. Those fall behind everything and never land. The near ones move more when you scroll. The two together make the window
look deep.

## How the letters are read

The top of a card is easy. The top of a word is not, and no browser tells you what shape a letter has. So the engine asks two
questions.

**Where is each letter?** The page knows. A DOM `Range` around a single letter gives the box that it is in. So lines that wrap,
kerning, letter spacing, and one word in another font are all right by themselves.

**What shape is it?** Each letter is drawn once, in its own font, on a small canvas that nobody sees. Then it is looked down
on: in every column, how far down is the first ink?

<img alt="The words Snowy joy as pixels, looked down on. Thin lines come down in every column and stop at the first ink. Those that go into the notches of the w and the y, or down to the hook of the j, are marked as too low. Below, the same words with snow on every letter and the notches clear." src="letters.svg" width="100%">

That row of heights is an edge like the top of a card, only less even, and the same snow lies on it. But not on all of it, or
the word could no longer be read:

- The inside of a u and the notches of a w stay clear: there the ink is higher on both sides.
- A full stop and the hook of a j are too low to be the top of anything.
- Every letter has its own snow. It does not run on from one to the next.
- In a heading of several lines it does not cover what hangs down from the line above.

Letters are looked at again when their font arrives late, when the words change, and when the window gets narrower and they
wrap in another place. Arabic joins its letters, so it is read word by word. White letters get snow that lies in shadow, since
white on white would only make them look taller. The words themselves are never touched: they can be selected, translated and
read out as before.

Some browsers mix noise into what a canvas gives back, so that a site cannot recognise them by it. Then nobody can tell where
the ink is, and the letters stay bare. Everything else works as usual.

## Day and night

The colours are six custom properties in [`snow.css`](../skills/let-it-snow/assets/snow.css). The engine reads them from the
canvas, as the browser worked them out. So a colour that you set on one card is the colour of the snow on that card.

Whether it is night, it sees for itself: by the usual names (`.dark`, `data-theme="dark"` and two more), or by how dark the
background of the page is. It looks again when something changes on `<html>` or `<body>`, or in the settings of the system.

## What it costs

On a page with snow on its menu, its headline and six cards, the engine takes 0.1 milliseconds of every frame, and 2 on a
processor slowed down six times. Both give 60 frames a second. ([The table](../README.md#accessibility-and-cost) says what it
was measured with.) The dearest moment is the start, when the snow is laid and the letters are read.

One loop does everything, and it sleeps when it has nothing to do: when the snow is switched off, when the tab is hidden, and
when the visitor's system asks for less motion (then it is a still picture of snow). Things more than a quarter of a window out
of view are not drawn. If sixty frames in a row take over 28 milliseconds on average, the falling snow is drawn at half the
resolution. If that makes it no faster, the snow was not to blame, and it is drawn sharply again.

## It checks itself

Most of what goes wrong with snow on a real page is not in the snow. It is a wrapper with a background, a card that clips, or
white on white. So the engine can look at the page that it is on:

```js
document.querySelector(".snow-sky").check()
```

Run that in the browser's console. It asks the browser what is painted over what at 96 points of the window. It looks for things
that cut the snow off, compares the colours by day and by night, and looks for the switch. What comes back is a list of what is
wrong, in plain words, each with what to do about it. A page that is in order gives an empty list. Your agent uses the same
list, and that is how it knows when it is done.
