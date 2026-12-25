// let-it-snow 1.0.0, MIT licence, (c) 2026 Arav Saxena, https://github.com/arav7781/let-it-snow
//
// Snow for a web page. It falls behind everything that is read, and it lies on the things that you choose: along the
// top of a card, a button or a picture, or on the letters of a heading. Flakes that land make it deeper, the pointer
// brushes it off, and the visitor can stop it.
//
//   import { letItSnow } from "./snow.js"
//   letItSnow()       it lies on everything that has a data-snow attribute
//
// One file, no dependencies, no build step. It needs snow.css, which has its colours. Importing it touches nothing, so a
// server can import it too.
//
//   1. the weather     is it snowing? the visitor decides, and that is remembered
//   2. a drift         snow along an edge: a depth for every column of it
//   3. the edges       the top of a box, and the tops of the letters in a line of text
//   4. lying           a canvas that sits on something, and the drifts that are drawn on it
//   5. falling         the flakes, the powder, and the bank along the foot of the window
//   6. the clock       one loop for all of it, which sleeps when there is nothing to do
//   7. letItSnow       finds the things, follows the page as it changes, wires up the switches
//   8. the season      from 1 December to 6 January
//   9. check           says in plain words what is wrong with the way it is set up
//
// It comes as it is, so the linter and the type checker of your app have nothing to do here (its types are in snow.d.ts):
/* eslint-disable */
// @ts-nocheck

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x)

/** A smooth wander between 0 and 1, always the same for the same place, in every browser. */
function wander(x, seed) {
  const at = (i) => {
    let h = Math.imul(i, 374761393) + Math.imul(seed, 668265263)
    h = Math.imul(h ^ (h >>> 13), 1274126177)
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296
  }
  const i = Math.floor(x)
  const f = x - i
  return at(i) + (at(i + 1) - at(i)) * f * f * (3 - 2 * f)
}

// ---------------------------------------------------------------- 1. the weather

let key = "snow" // where it is remembered, in localStorage; null: nowhere
let snowing = null // nobody has asked yet
const told = new Set()

/** Is it snowing? The visitor can stop it, and it stays that way the next time they come. */
export const weather = {
  snowing() {
    if (typeof document === "undefined") return true // a server cannot know what they chose, so it says yes
    if (snowing === null) {
      try {
        snowing = !key || localStorage.getItem(key) !== "off"
      } catch {
        snowing = true // no storage (a private window): it snows
      }
    }
    return snowing
  },
  set(on) {
    snowing = !!on
    try {
      if (key) localStorage.setItem(key, on ? "on" : "off")
    } catch {
      // then it holds until the page is closed
    }
    told.forEach((tell) => tell(snowing))
  },
  subscribe(tell) {
    told.add(tell)
    return () => {
      told.delete(tell)
    }
  },
}

// ---------------------------------------------------------------- 2. a drift

const STEEP = 1.15 // the steepest that it stands: the rise from one column to the next, over the width of a column
const LIES = 0.8 // how much of the depth that it could have it starts with, and fills back in to

/**
 * Snow lying along an edge. It has a depth for every column. Flakes add to it where they land, it slumps wherever it is
 * steeper than snow will stand, the pointer can brush it off, and it fills in again while it snows.
 */
function createDrift(seed) {
  let top = new Float32Array(0) // the edge that it lies on: a y for every column, NaN where there is nothing
  let deep = top // how deep it is
  let limit = top // the deepest it gets. It varies along the edge, and is nothing where that is too steep to lie on
  let thick = null // how thick the thing is under it, if that is thin: it hangs down over it no further than that
  let step = 3 // pixels to a column
  let most = 12
  let on = true
  let dirty = false
  let filling = false
  let slumping = 0 // turns that it may still need to finish slumping
  let fill = 0 // seconds until it next fills in or melts a little

  const lies = (i) => i >= 0 && i < top.length && top[i] === top[i]
  const column = (x) => Math.floor(x / step)
  const has = (i) => lies(i) && deep[i] > 0.6

  /** It slides down from a column that stands too far above the next one. True while any of it is moving. */
  const slump = () => {
    const n = top.length
    const rise = STEEP * step
    let slid = false
    const pass = (i, j) => {
      if (!lies(i) || deep[i] <= 0) return
      if (!lies(j) || !limit[j]) {
        // the end of the thing, or of what is flat enough: nothing holds it there, so it rounds off
        const keep = most * 0.4
        if (deep[i] > keep + 0.05) {
          deep[i] += (keep - deep[i]) * 0.5
          slid = true
        }
        return
      }
      const over = top[j] - deep[j] - (top[i] - deep[i]) - rise
      if (over > 0.05) {
        const go = Math.min(deep[i], over * 0.5)
        deep[i] -= go
        // where it is too steep to lie, or as deep as it gets, the rest falls off
        deep[j] = Math.min(Math.max(deep[j], limit[j]), deep[j] + go)
        slid = true
      }
    }
    for (let i = 0; i < n; i++) {
      pass(i, i + 1)
      pass(n - 1 - i, n - 2 - i)
    }
    return slid
  }

  /** One stretch of it: a soft top, and an underside that hangs over the edge in rounded lobes. */
  const blanket = (g, from, to, colours) => {
    const upper = [], lower = []
    let all = 0
    for (let i = from; i <= to; i++) {
      const x = i * step + step / 2
      const a = Math.max(from, i - 1), b = Math.min(to, i + 1)
      const d = (deep[a] + deep[i] * 2 + deep[b]) / 4
      const y = (top[a] + top[i] * 2 + top[b]) / 4
      const lobe = Math.pow(wander(x / (most * 1.15), seed + 3), 1.4)
      const hang = Math.min(d, most * 0.8) * (0.1 + 0.62 * lobe)
      all += d
      upper.push(x, y - d)
      lower.push(x, y + (thick ? Math.min(hang, thick[i] * 0.4) : hang))
    }
    const n = upper.length
    const path = new Path2D()
    const midway = (p, k, j) => path.quadraticCurveTo(p[k], p[k + 1], (p[k] + p[j]) / 2, (p[k + 1] + p[j + 1]) / 2)
    path.moveTo(lower[0], lower[1])
    // rounded over at each end, a little past the last column
    path.quadraticCurveTo(lower[0] - step * 0.9, (lower[1] + upper[1]) / 2, upper[0], upper[1])
    for (let k = 2; k < n; k += 2) midway(upper, k - 2, k)
    path.lineTo(upper[n - 2], upper[n - 1])
    path.quadraticCurveTo(lower[n - 2] + step * 0.9, (lower[n - 1] + upper[n - 1]) / 2, lower[n - 2], lower[n - 1])
    for (let k = n - 2; k > 0; k -= 2) midway(lower, k, k - 2)
    path.closePath()
    // two flat tones: the snow in its own shade, and over that the lit snow, a little higher, so that the shade shows
    // along the underside (less of it while the snow is still thin)
    const shade = Math.min(most * 0.19, (all / (to - from + 1)) * 0.45)
    g.fillStyle = colours.shade
    g.fill(path)
    g.save()
    g.clip(path)
    g.translate(-most * 0.05, -Math.max(1, shade))
    g.fillStyle = colours.snow
    g.fill(path)
    g.restore()
  }

  return {
    /** The thing has changed: lie on its new edge. */
    fit(edge) {
      const same = edge.step === step && edge.top.length === top.length && edge.top.every((y, i) => !(Math.abs(y - top[i]) > 1) && (y === y) === lies(i))
      const was = deep
      const { even = 0.42 } = edge // how deep it is in the hollows, over how deep it is on the mounds
      ;({ top, step, most, thick = null } = edge)
      const n = top.length
      deep = new Float32Array(n)
      limit = new Float32Array(n)
      for (let i = 0; i < n; i++) {
        if (!lies(i)) continue
        const x = i * step
        // mounds and hollows along it, broad ones with small ones on them
        const mound = (even + (1 - even) * wander(x / (most * 5.5), seed)) * (0.82 + 0.18 * wander(x / (most * 1.7), seed + 7))
        // none on a side that is too steep
        const l = lies(i - 1) && lies(i - 2) ? i - 2 : i, r = lies(i + 1) && lies(i + 2) ? i + 2 : i
        limit[i] = Math.abs(top[r] - top[l]) > STEEP * step * (r - l) ? 0 : most * mound
      }
      for (let i = 0; i < n; i++) {
        if (edge.room) limit[i] = Math.min(limit[i], edge.room[i] || 0)
        deep[i] = same ? Math.min(was[i], limit[i]) : on ? limit[i] * LIES : 0
      }
      for (let k = 0; k < 60 && slump(); k++);
      slumping = 6
      dirty = true
    },
    /** The y of its surface at x; NaN where there is nothing for it to lie on. */
    surface(x) {
      const i = column(x)
      return lies(i) ? top[i] - deep[i] : NaN
    },
    /** Some more lands at x. False if it is as deep there as it gets, and the flake falls past. */
    land(x, amount) {
      const mid = column(x)
      if (!on || !lies(mid) || deep[mid] >= limit[mid]) return false
      // a flake spreads over the columns on either side of where it lands
      for (let k = -3; k <= 3; k++) {
        const i = mid + k
        if (lies(i)) deep[i] = Math.min(Math.max(deep[i], limit[i]), deep[i] + amount * (1 - Math.abs(k) / 4))
      }
      slumping = Math.max(slumping, 4)
      return (dirty = true)
    },
    /** Brush it off around x. Returns how much came away. */
    brush(x, reach) {
      const mid = column(x)
      const span = Math.ceil(reach / step)
      let off = 0
      for (let i = mid - span; i <= mid + span; i++) {
        if (!lies(i)) continue
        const go = deep[i] * Math.min(1, (1 - Math.abs(i - mid) / (span + 1)) * 1.5)
        deep[i] -= go
        off += go * step
      }
      if (off > 0.5) {
        slumping = Math.max(slumping, 10)
        dirty = true
      }
      return off
    },
    /** Whether there should be any. It melts away, and builds up again, little by little, or all at once. */
    cover(want, atOnce) {
      on = want
      fill = 0
      filling = true
      if (!atOnce) return
      for (let i = 0; i < deep.length; i++) deep[i] = on ? limit[i] * LIES : 0
      for (let k = 0; k < 60 && slump(); k++);
      dirty = true
    },
    /** A moment passes: it slumps, fills in or melts. Says whether it has to be drawn again, and whether there is more to come. */
    settle(dt) {
      fill -= dt
      if (fill <= 0 && dt) {
        // melting is quick and smooth; filling in is slow, and done a little at a time to save drawing it
        filling = false
        for (let i = 0; i < deep.length; i++) {
          if (on ? deep[i] < limit[i] * LIES - 0.35 : deep[i] > 0) {
            deep[i] = on ? deep[i] + (limit[i] * LIES - deep[i]) * 0.03 : deep[i] < 0.3 ? 0 : deep[i] * (1 - Math.min(0.5, dt * 4.5))
            filling = true
          }
        }
        fill = on ? 0.3 : 0
        if (filling) dirty = true
      }
      if (slumping > 0 && dt) {
        slumping--
        if (slump()) slumping = Math.max(slumping, 1)
        dirty = true
      }
      const changed = dirty
      dirty = false
      return { changed, more: filling || slumping > 0 }
    },
    draw(g, colours) {
      for (let i = 0; i < top.length; ) {
        if (!has(i)) {
          i++
          continue
        }
        const from = i
        while (has(i)) i++
        if (i - from > 2) blanket(g, from, i - 1, colours)
      }
    },
  }
}

// ---------------------------------------------------------------- 3. the edges

/** The size of an element, before any transform. A shape in an SVG has only the box that it is drawn in. */
function sizeOf(el) {
  const box = el.getBoundingClientRect()
  return { width: el.offsetWidth ?? box.width, tall: el.offsetHeight ?? box.height }
}

/** The two upper corners of a box, each as how far it goes [across, down], the way that the browser draws them. */
function corners(el, width, height) {
  const css = getComputedStyle(el)
  const long = (value, whole) => parseFloat(value) * (value.endsWith("%") ? whole / 100 : 1) || 0
  const [left, right, rightFoot, leftFoot] = ["TopLeft", "TopRight", "BottomRight", "BottomLeft"].map((at) => {
    const [x, y = x] = css[`border${at}Radius`].split(" ")
    return [long(x, width), long(y, height)]
  })
  // corners that do not fit are all made smaller together (a pill has 9999px)
  const fit = Math.min(1, width / (left[0] + right[0]), height / (left[1] + leftFoot[1]), height / (right[1] + rightFoot[1]))
  return [left, right].map((c) => c.map((r) => r * fit))
}

/** The top of a box with round corners, a y for every column of it. */
function boxTop(width, step, [left, right]) {
  const top = new Float32Array(Math.ceil(width / step))
  const down = (edge, [across, r]) => (edge < across ? r - r * Math.sqrt(1 - (1 - edge / across) ** 2) : 0)
  for (let i = 0; i < top.length; i++) {
    const x = i * step + step / 2
    // it stops short of where a corner turns down, and just short of the end of a square one
    const short = x < Math.max(step, left[0] * 0.22) || width - x < Math.max(step, right[0] * 0.22)
    top[i] = short ? NaN : Math.max(down(x, left), down(width - x, right))
  }
  return top
}

// The letters of a heading. Where each one is, the page is asked: that way wrapping, letter-spacing, kerning and a word
// in another font are right by themselves. Then each is set in its own font on a small canvas that nobody sees, and
// looked down on: the highest ink in every column is where snow would lie.

const JOINED = /[\u0600-\u08ff\ufb50-\ufdff\ufe70-\ufefc]/ // Arabic and its like: the letters join up, so it goes word by word

/** A text in pieces, each with where it starts: letters as a reader counts them (an emoji is one), or words. */
function pieces(text) {
  if (globalThis.Intl?.Segmenter) return [...new Intl.Segmenter(undefined, { granularity: JOINED.test(text) ? "word" : "grapheme" }).segment(text)]
  let index = 0
  return Array.from(text, (segment) => ({ segment, index: (index += segment.length) - segment.length }))
}

/** Is a word there for a screen reader only, or not to be seen yet? */
function unseen(word, el) {
  for (let e = word; e && e !== el; e = e.parentElement) if (e.offsetWidth < 2 || e.offsetHeight < 2 || getComputedStyle(e).opacity === "0") return true
  return getComputedStyle(word).visibility !== "visible"
}

/** Every letter in an element that shows: its font, and where it is, in pixels from the corner of the element. */
function lettersOf(el) {
  const box = el.getBoundingClientRect()
  const cut = clips(el) // a heading that ends in "..." after two lines has more letters than one sees
  const zoom = box.width / el.offsetWidth || 1 // it may be drawn larger or smaller than it is, by a transform
  const range = document.createRange()
  const texts = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  const letters = []
  while (texts.nextNode()) {
    const { data, parentElement: around } = texts.currentNode
    if (!data.trim() || unseen(around, el)) continue
    const css = getComputedStyle(around)
    const { textTransform, direction, fontVariantCaps: caps } = css
    const font = `${css.fontStyle} ${css.fontWeight} ${css.fontSize} ${css.fontFamily}`
    for (const { segment, index } of pieces(data)) {
      if (!segment.trim()) continue
      range.setStart(texts.currentNode, index)
      range.setEnd(texts.currentNode, index + segment.length)
      const r = range.getBoundingClientRect()
      if (!r.width || (cut && (r.top + r.height / 2 > box.bottom || r.left + r.width / 2 > box.right))) continue
      const first = !index || /\s/.test(data[index - 1])
      const capital = textTransform === "uppercase" || (textTransform === "capitalize" && first)
      letters.push({
        text: capital ? segment.toUpperCase() : textTransform === "lowercase" ? segment.toLowerCase() : segment,
        font, caps, direction,
        size: parseFloat(css.fontSize),
        left: (r.left - box.left) / zoom,
        top: (r.top - box.top) / zoom,
        width: r.width / zoom,
        height: r.height / zoom,
      })
    }
  }
  return letters
}

const SPARE = 0.4 // how far a letter may reach out of its own box, over its size: an italic f, an accent
let desk = null // the canvas that letters are looked at on
const inks = new Map() // those that have been looked at: a heading is measured again at every width of the window

/**
 * A letter, looked down on. `at` says what is under a place across it: where its ink starts, how thick that is, and where
 * the last of it ends; nothing if there is none. `base` is where its baseline is.
 */
function inkOf(letter) {
  const key = [letter.text, letter.font, letter.caps, letter.direction, letter.height.toFixed(1)].join()
  if (inks.has(key)) return inks.get(key)
  desk ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true })
  const fine = letter.size > 90 ? 1 : 2 // pixels to a point
  const spare = letter.size * SPARE
  const w = Math.ceil((letter.width + spare * 2) * fine), h = Math.ceil((letter.height + spare * 2) * fine)
  if (desk.canvas.width < w) desk.canvas.width = w
  if (desk.canvas.height < h) desk.canvas.height = h
  desk.setTransform(fine, 0, 0, fine, 0, 0)
  desk.clearRect(0, 0, w, h)
  desk.font = letter.font
  desk.fontVariantCaps = letter.caps
  desk.direction = letter.direction
  desk.textAlign = "left"
  // the box that the page gave us runs from the top of the font to the foot of it: that says where the baseline is
  const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = desk.measureText("x")
  const base = (letter.height * up) / (up + down)
  desk.fillText(letter.text, spare, spare + base)
  const pixels = desk.getImageData(0, 0, w, h).data
  const under = []
  // (a browser that will not be recognised by what it draws gives noise here, also in the corner, which is empty: then
  // nobody knows where the letters are, and there is no snow on them)
  for (let x = 0; x < w && !pixels[3]; x++) {
    const black = (y) => pixels[(y * w + x) * 4 + 3] > 127
    let a = 0, z = h - 1
    while (a < h && !black(a)) a++
    if (a === h) continue
    let b = a
    while (b < h && black(b)) b++
    while (!black(z)) z--
    under[x] = { top: a / fine - spare, thick: (b - a) / fine, foot: (z + 1) / fine - spare }
  }
  const ink = { base, at: (x) => under[Math.round((x + spare) * fine)] }
  if (inks.size > 200) inks.clear() // (the size of the letters may hang on the width of the window)
  inks.set(key, ink)
  return ink
}

/** The edges that snow lies on, one for every line of these letters. */
function lineTops(letters, width, step) {
  const columns = Math.ceil(width / step)
  const lines = []
  letters.forEach((letter, n) => {
    const letterInk = inkOf(letter)
    const base = letter.top + letterInk.base
    const from = Math.max(0, Math.floor((letter.left - letter.size * SPARE) / step))
    const to = Math.min(columns - 1, Math.ceil((letter.left + letter.width + letter.size * SPARE) / step))
    const ink = [] // what of it is over which column of the heading
    for (let i = from; i <= to; i++) {
      const under = letterInk.at((i + 0.5) * step - letter.left)
      if (under) ink.push({ i, top: letter.top + under.top, thick: under.thick, foot: letter.top + under.foot })
    }
    let line = lines.find((l) => Math.abs(l.base - base) < letter.size * 0.5)
    if (!line) {
      const none = () => new Float32Array(columns).fill(NaN)
      lines.push((line = { base, size: 0, top: none(), thick: none(), foot: none(), whose: [] }))
    }
    line.size = Math.max(line.size, letter.size)
    // The inside of a u and the notch of a v stay clear, or the letter would fill up: that is where the ink is higher on
    // both sides of the column.
    let high = Infinity
    const before = ink.map((c) => (high = Math.min(high, c.top)))
    high = Infinity
    for (let k = ink.length - 1; k >= 0; k--) {
      const { i, top, thick, foot } = ink[k]
      high = Math.min(high, top)
      if (!(line.foot[i] > foot)) line.foot[i] = foot
      if (top - Math.max(before[k], high) > letter.size * 0.16 && !JOINED.test(letter.text)) continue
      if (line.top[i] <= top) continue
      line.top[i] = top
      line.thick[i] = thick
      line.whose[i] = n
    }
  })
  lines.sort((a, b) => a.base - b.base)
  return lines.map(({ base, size, top, thick, foot, whose }, n) => {
    const highest = Math.min(...top.filter((y) => y === y))
    const room = new Float32Array(columns).fill(Infinity)
    for (let i = 0; i < columns; i++) {
      // a full stop, the foot of an L, the hook of a j: too low to be the top of anything
      if (base - top[i] < (base - highest) * 0.42) top[i] = NaN
      // it must not cover what hangs down from the line above
      const over = lines[n - 1]?.foot ?? []
      for (const j of [i - 1, i, i + 1]) if (over[j] > -Infinity) room[i] = Math.min(room[i], Math.max(0, top[i] - over[j] - 2))
    }
    for (let i = 1; i < columns; i++) {
      // it does not run on from one letter to the next, or down the side of one: the lower one starts afresh
      if (whose[i] !== whose[i - 1] || Math.abs(top[i] - top[i - 1]) > size * 0.1) {
        if (top[i] > top[i - 1]) top[i] = NaN
        else if (top[i] <= top[i - 1]) top[i - 1] = NaN
      }
    }
    return { top, thick, room, size, highest, lowest: Math.max(...top.filter((y) => y === y)) }
  }).filter((line) => line.lowest > -Infinity)
}

// ---------------------------------------------------------------- 4. lying

const lying = new Set() // everything that snow lies on
const holding = new Map() // the elements that the canvases are in: for how many, and what has been done to them

/** Make an element hold what is placed in it. Returns the way back. */
function hold(el) {
  if (el === document.body) return () => {}
  const held = holding.get(el) ?? { times: 0 }
  if (!held.times++) {
    holding.set(el, held)
    relative(held, el)
    // a class may place it later on: a bar that sticks to the window once the page is scrolled
    held.eye = new MutationObserver((changes) => changes.some((c) => c.attributeName !== "style") && relative(held, el))
    held.eye.observe(el, { attributes: true })
  }
  return () => {
    if (--held.times) return
    holding.delete(el)
    held.eye.disconnect()
    held.back?.()
  }
}

/** It is made `position: relative`, but only while its own styles do not place it: a bar that sticks has to go on sticking. */
function relative(held, el) {
  held.back?.()
  held.back = null
  if (getComputedStyle(el).position !== "static") return
  const was = el.getAttribute("style"), position = el.style.position
  el.style.position = "relative"
  const made = el.getAttribute("style")
  held.back = () => {
    if (el.style.position !== "relative") return // somebody else has placed it since
    const same = el.getAttribute("style") === made
    el.style.position = position
    // if nobody has touched its style, it gets back the very words that were there
    if (same && was === null) el.removeAttribute("style")
    else if (same && was !== el.getAttribute("style")) el.setAttribute("style", was)
  }
}

/**
 * A canvas that sits on something, and the snow on it. It is best placed in the thing itself: then it moves and scrolls
 * with it and can never lag behind. One that is elsewhere (see `placeFor`) is moved along whenever the thing has moved.
 * `measure` says how large it is and which edges it lies on; `moved` whether they are somewhere else by now.
 */
function lie(canvas, el, seed, measure, moved) {
  const g = canvas.getContext("2d")
  const css = getComputedStyle(canvas) // it stays up to date by itself
  const parent = canvas.parentElement
  const inside = parent === el
  const letGo = hold(parent)
  const round = [] // the styles of the thing, and of what is round it, as far as they are not round the canvas too
  if (!inside) for (let e = el; e && e !== parent; e = e.parentElement) round.push(getComputedStyle(e))

  let drifts = []
  let colours = null
  let width = 0, height = 0
  let above = 0, side = 0 // how much of the canvas is over the top of the thing, and to the left of it
  let x = 0, y = 0, zoom = 1 // of a canvas that is not inside the thing
  let dirty = true
  let looked = 0

  /** Go where the thing is: as far as it is out, and as large as the thing is drawn, if a transform has made it larger. */
  const follow = () => {
    const a = el.getBoundingClientRect(), b = canvas.getBoundingClientRect()
    const large = a.width / (el.offsetWidth || a.width) || 1
    const outer = b.width / width / zoom || 1 // how large everything is drawn here
    const dx = (a.left - side * large - b.left) / outer, dy = (a.top - above * large - b.top) / outer
    if (Math.abs(large / outer - zoom) > 0.002) canvas.style.transform = `scale(${(zoom = large / outer)})`
    if (Math.abs(dx) > 0.2) canvas.style.left = `${(x += dx)}px`
    if (Math.abs(dy) > 0.2) canvas.style.top = `${(y += dy)}px`
    const seen = round.reduce((all, s) => (s.visibility === "visible" ? all * s.opacity : 0), 1)
    if (seen !== +css.opacity) canvas.style.opacity = seen
  }

  const draw = () => {
    dirty = false
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const w = Math.round(width * dpr), h = Math.round(height * dpr)
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.clearRect(0, 0, width, height)
    g.translate(side, 0)
    drifts.forEach((d) => d.draw(g, colours))
  }

  const piece = {
    canvas, el,
    letters: !!moved,
    seen: true, // until the clock says that it is out of view
    /** How high over the top of the thing the snow reaches. */
    get above() {
      return above
    },
    /** Lie on it as it is now. */
    lay() {
      const size = measure()
      width = 0
      if (size) {
        ;({ width, height, above, side = 0 } = size)
        drifts = size.edges.map((edge, n) => {
          const drift = drifts[n] ?? createDrift(seed + n * 17)
          if (!drifts[n] && !weather.snowing()) drift.cover(false, true)
          drift.fit(edge)
          return drift
        })
        canvas.style.width = `${width}px`
        canvas.style.height = `${height}px`
        if (inside) {
          // a child is placed inside the border of its parent, and the snow lies on the outside of it
          canvas.style.left = `${-el.clientLeft - side}px`
          canvas.style.top = `${-el.clientTop - above}px`
        }
      }
      canvas.hidden = !width || !colours
      dirty = true
      wake()
    },
    look() {
      const [snow, shade] = ["--snow", "--snow-shade"].map((name) => css.getPropertyValue(name).trim())
      let now = snow ? { snow, shade } : null
      // white snow on white letters would only make them taller: there it lies in shadow
      if (now && moved && alike(getComputedStyle(el).color, snow)) now = { snow: mix(snow, shade, 0.45), shade: mix(shade, "#000", 0.15) }
      if (now?.snow === colours?.snow && now?.shade === colours?.shade) return
      colours = now
      canvas.hidden = !width || !colours // (without snow.css there is nothing to draw it with, and it would be in the way)
      dirty = true
    },
    cover(on) {
      drifts.forEach((d) => d.cover(on, still || !piece.seen))
    },
    /** Where it is on the window; nothing if there is none of it to be seen. */
    place() {
      if (!piece.seen || !width || !colours) return null
      if (!inside) follow()
      const { left, top, right } = canvas.getBoundingClientRect()
      return { piece, left: left + side, top, right }
    },
    /** A flake comes down at x, from one height to another: is it caught here? */
    catches: (x, from, to, amount) => drifts.some((d) => from < d.surface(x) && to >= d.surface(x) && d.land(x, amount)),
    /** Something goes through it at (x, y): how much came away, and at what height. */
    brush(x, y, reach) {
      for (const d of drifts) {
        const surface = d.surface(x)
        if (Math.abs(y - surface - 5) < 13) return { off: d.brush(x, reach), surface }
      }
      return null
    },
    /** A moment passes. True while there is more to come. */
    settle(dt, now) {
      if (moved && (still || now - looked > 500)) {
        looked = now
        if (moved()) piece.lay()
      }
      let more = false
      for (const d of drifts) {
        const s = d.settle(dt)
        dirty ||= s.changed
        more ||= s.more
      }
      if (dirty) draw()
      return more
    },
  }

  // It says the size once to begin with, and it speaks just before the page is painted: so the snow is there in the same
  // frame, and never the old picture of it, stretched to the new size. (What is further down waits until it comes near.)
  const watcher = new ResizeObserver(() => {
    piece.lay()
    if (piece.place()?.top < window.innerHeight) draw()
  })
  watcher.observe(el)
  if (!inside) watcher.observe(parent)
  const leave = join(lying, piece)
  return {
    piece,
    /** Have it measured once more, as if it had another size. */
    again() {
      watcher.unobserve(el)
      watcher.observe(el)
    },
    stop() {
      if (!lying.has(piece)) return
      watcher.disconnect()
      leave()
      letGo()
      canvas.width = 0 // nothing stays behind on it, and its memory is given back
    },
  }
}

/**
 * Snow along the top of a box. The canvas is a child of the box (class "snow-cap"), which has to let what is in it hang
 * over its edge. `deep` is about how deep it gets, in pixels; another `seed` gives other mounds. One that cannot be a
 * child of the box can say what it lies on: `on`.
 */
export function lieOn(canvas, { deep = 13, seed = 1, on = canvas.parentElement } = {}) {
  const step = 3
  const { stop } = lie(canvas, on, seed, () => {
    const { width, tall } = sizeOf(on)
    if (!width || !deep) return null
    const above = Math.ceil(deep * 1.1) + 2
    const top = boxTop(width, step, corners(on, width, tall))
    // a picture at the top of a round card that clips it: the corners that one sees are those of the card
    const box = on.getBoundingClientRect()
    for (let e = on.parentElement; e && !e.contains(canvas); e = e.parentElement) {
      if (!clips(e)) continue
      const size = sizeOf(e), at = e.getBoundingClientRect()
      const over = boxTop(size.width, step, corners(e, size.width, size.tall))
      top.forEach((y, i) => (top[i] = Math.max(y, at.top - box.top + (over[Math.round(i + (box.left - at.left) / step)] ?? NaN))))
    }
    const lowest = Math.max(0, ...top.filter((y) => y === y))
    const thick = tall < deep ? top.map(() => tall) : null
    return { width, above, height: Math.ceil(above + lowest + deep * 0.9) + 2, edges: [{ top: top.map((y) => y + above), thick, step, most: deep }] }
  })
  return { stop }
}

/**
 * Snow on the letters of a heading: on every line, and on every letter by itself. The canvas is a child of the heading
 * (class "snow-cap"). It gets about a sixth as deep as the letters are large, unless `deep` says otherwise.
 */
export function lieOnLetters(canvas, { deep, seed = 1, on = canvas.parentElement } = {}) {
  let ready = false
  let last = ""
  const said = (letters) => letters.map((l) => [l.text, l.font, Math.round(l.left), Math.round(l.top)]).join()
  const measure = () => {
    const letters = ready && on.offsetWidth ? lettersOf(on) : []
    last = said(letters)
    if (!letters.length || deep === 0) return null
    const size = Math.max(...letters.map((l) => l.size))
    const step = clamp(size / 36, 1, 3)
    // a little wider than the heading, so that the first letter is not cut short, if the window has room for that
    const box = on.getBoundingClientRect()
    const side = Math.floor(clamp(Math.min(box.left, document.documentElement.clientWidth - box.right), 0, 4))
    const lines = lineTops(letters, on.offsetWidth, step)
    if (!lines.length) return null
    const most = (line) => deep ?? line.size * 0.16
    const above = Math.ceil(Math.max(...lines.map((l) => most(l) * 1.1 + 2 - l.highest)))
    const lowest = Math.max(...lines.map((l) => l.lowest + most(l)))
    return {
      above, side,
      width: on.offsetWidth + side * 2,
      height: Math.ceil(above + lowest) + 2,
      edges: lines.map((l) => ({ top: l.top.map((y) => y + above), thick: l.thick, room: l.room, step, most: most(l), even: 0.7 })),
    }
  }
  const moved = () => {
    if (!ready || said(lettersOf(on)) === last) return false
    inks.clear() // (a font can come without a word: these are the same letters, but they look different)
    return true
  }
  const { piece, again, stop } = lie(canvas, on, seed, measure, moved)
  // the letters are read once their font is there, and again when another one comes
  const read = () => {
    ready = true
    inks.clear()
    again()
  }
  document.fonts.ready.then(() => lying.has(piece) && read())
  document.fonts.addEventListener("loadingdone", read)
  // other words are noticed while it snows; a still picture has to be told of them
  const words = new MutationObserver(wake)
  words.observe(on, { childList: true, characterData: true, subtree: true })
  return {
    stop() {
      document.fonts.removeEventListener("loadingdone", read)
      words.disconnect()
      stop()
    },
  }
}

// ---------------------------------------------------------------- 5. falling

const BALL = 32, STAR = 48 // pixels across their pictures: not much larger than they are drawn, or their edges get hard
const STARS = [[6, 0.17], [8, 0.12], [6, 0.11], [4, 0.16]] // the stars among them: how many arms, and how wide

/** The pictures of the flakes, in the colours of the theme: a ball of snow and some small stars, each with a soft shadow that shows it against a pale page. */
function pictures(white, shadow) {
  const make = (size, draw) => {
    const c = document.createElement("canvas")
    c.width = c.height = size
    const g = c.getContext("2d")
    g.translate(size / 2, size / 2)
    g.fillStyle = white
    g.shadowColor = shadow
    g.shadowBlur = size * 0.12
    g.shadowOffsetY = size * 0.06
    draw(g, size / 2)
    return c
  }
  const ball = make(BALL, (g, r) => {
    g.beginPath()
    g.arc(0, 0, r * 0.62, 0, 7)
    g.fill()
  })
  const stars = STARS.map(([arms, w]) =>
    make(STAR, (g, r) => {
      // each arm is a petal: narrow at the heart, round at the tip
      const petals = new Path2D()
      for (let i = 0; i < arms; i++) {
        const petal = new Path2D()
        petal.moveTo(0, 0)
        petal.bezierCurveTo(r * w * 0.5, -r * 0.3, r * w * 1.5, -r * 0.82, 0, -r * 0.84)
        petal.bezierCurveTo(-r * w * 1.5, -r * 0.82, -r * w * 0.5, -r * 0.3, 0, 0)
        petals.addPath(petal, new DOMMatrix().rotateSelf((360 / arms) * i))
      }
      g.fill(petals)
    }),
  )
  return [ball, ...stars]
}

const skies = new Set() // the canvases that it falls on: one, as a rule

/**
 * Let it fall on a canvas (class "snow-sky") that covers the window and is behind everything that is read. It is meant
 * to be calm: few flakes, slow, no gusts, and the pointer stirs only what is near it. Flakes land on whatever snow is
 * lying on. Along the foot of the window it settles too, deeper the further down the page the reader is.
 */
export function fallOn(canvas, { amount = 1, bank = true, brush = true } = {}) {
  const g = canvas.getContext("2d")
  const css = getComputedStyle(canvas)
  const flakes = [], powder = []
  const pointer = { x: 0, y: 0, vx: 0, vy: 0, at: -1e9 }
  let on = weather.snowing()
  let width = 0, height = 0, dpr = 1
  let art = null, colours = "", banks = []
  let t = 0
  let page = null, scrollTop = 0 // what is scrolled (see the clock), and how far it was
  let level = on ? 1 : 0 // how much snow there is: when it is stopped the flakes fade and the bank sinks away
  let read = 0 // how far down the page the reader is, eased

  /**
   * A new flake: anywhere on the window, just over the top of it, or on its way down from well above. `near` is 0 far
   * off, small and slow, and 1 close by, large and quick. vx and vy are what the pointer has given it.
   */
  const fresh = (from) => {
    const near = Math.pow(Math.random(), 1.7)
    const star = near > 0.12 && Math.random() < 0.24
    return {
      x: Math.random() * (width + 80) - 40,
      y: from === "anywhere" ? Math.random() * height : -20 - Math.random() * (from === "top" ? 40 : height),
      near,
      size: star ? 9 + near * 11 : 3.2 + near * 8.5,
      fall: 17 + near * 44 + Math.random() * 9,
      vx: 0,
      vy: 0,
      sway: 5 + Math.random() * 13,
      pace: 0.35 + Math.random() * 0.6,
      turn: Math.random() * 7,
      spin: (Math.random() - 0.5) * 0.9,
      kind: star ? 1 + Math.floor(Math.random() * STARS.length) : 0,
    }
  }
  /** As many as there should be on a window of this size. */
  const fill = (from) => {
    if (!width) return // (it is not laid out yet; when it is, it is filled)
    const n = on ? Math.round(clamp((width * height) / 12500, 26, 150) * amount * (still ? 0.6 : 1)) : flakes.length
    while (flakes.length < n) flakes.push(fresh(still ? "anywhere" : from))
    flakes.length = n
  }

  const layout = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight, s = Math.min(window.devicePixelRatio || 1, sharp)
    if (!w || !h || (w === width && h === height && s === dpr)) return // (it has no size while the page is printed)
    // the flakes spread out with the window
    for (const f of flakes) {
      f.x *= w / width
      f.y *= h / height
    }
    width = w
    height = h
    dpr = s
    canvas.width = Math.round(w * s)
    canvas.height = Math.round(h * s)
    g.imageSmoothingQuality = "high"
    fill("anywhere")
  }

  /** How high the bank along the foot of the window stands at x; k is 0 for the near one and 1 for the far one. */
  const bankAt = (x, k) => {
    const most = (6 + read * Math.min(height * 0.13, 120)) * level
    return most * (0.55 + 0.45 * wander(x / 210 + k * 9, 4 + k)) + (k ? most * 0.35 : 0)
  }

  const draw = () => {
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.clearRect(0, 0, width, height)
    for (const f of flakes) {
      if (f.y < -20) continue
      g.globalAlpha = (0.5 + f.near * 0.5) * level
      if (f.kind) {
        const c = Math.cos(f.turn) * dpr, s = Math.sin(f.turn) * dpr
        g.setTransform(c, s, -s, c, f.x * dpr, f.y * dpr)
        g.drawImage(art[f.kind], -f.size / 2, -f.size / 2, f.size, f.size)
        g.setTransform(dpr, 0, 0, dpr, 0, 0)
      } else g.drawImage(art[0], f.x - f.size / 2, f.y - f.size / 2, f.size, f.size)
    }
    for (const p of powder) {
      g.globalAlpha = clamp(p.life * 2, 0, 1)
      g.drawImage(art[0], p.x - p.size / 2, p.y - p.size / 2, p.size, p.size)
    }
    g.globalAlpha = 1
    if (!bank || level < 0.01) return
    for (const k of [1, 0]) {
      g.beginPath()
      g.moveTo(0, height)
      for (let x = 0; x <= width + 16; x += 16) g.lineTo(x, height - bankAt(x, k))
      g.lineTo(width + 16, height)
      g.fillStyle = banks[k]
      g.fill()
    }
  }

  /** The pointer goes through the snow on something: it comes away in a puff. */
  const sweep = (here) => {
    for (const { piece, left, top, right } of here) {
      if (pointer.x < left - 4 || pointer.x > right + 4) continue
      const gone = piece.brush(pointer.x - left, pointer.y - top, 13 + Math.min(18, Math.hypot(pointer.vx, pointer.vy) * 0.02))
      const n = gone ? Math.min(16, Math.round(gone.off / 16)) : 0
      for (let i = 0; i < n && powder.length < 160; i++)
        powder.push({
          x: pointer.x + (Math.random() - 0.5) * 26,
          y: top + gone.surface - Math.random() * 5,
          vx: pointer.vx * 0.16 + (Math.random() - 0.5) * 90,
          vy: -40 - Math.random() * 100 + Math.min(0, pointer.vy * 0.1),
          life: 0.5 + Math.random() * 0.5,
          size: 2.5 + Math.random() * 4.5,
        })
    }
  }

  const fall = (dt, here, scrolled) => {
    const stirring = performance.now() - pointer.at < 120
    if (stirring) sweep(here)
    const breeze = Math.sin(t * 0.11) * 7 + Math.sin(t * 0.043 + 2) * 9
    const ease = Math.exp(-dt * 1.8)
    for (const f of flakes) {
      if (stirring) {
        const dx = f.x - pointer.x, dy = f.y - pointer.y
        const far = Math.hypot(dx, dy)
        if (far < 100 && far > 0.1) {
          const push = (1 - far / 100) ** 2 * dt
          f.vx += ((dx / far) * 420 + pointer.vx * 0.55) * push
          f.vy += ((dy / far) * 300 + pointer.vy * 0.4) * push
        }
      }
      f.vx *= ease
      f.vy *= ease
      f.x += (breeze * (0.4 + f.near) + Math.cos(t * f.pace + f.turn) * f.sway * 0.7 + f.vx) * dt
      const y = f.y + (f.fall + f.vy) * dt
      f.turn += f.spin * dt
      // it lands on the first thing it meets that has room for it (the far ones fall behind everything)
      const landed = f.near > 0.16 && here.some(({ piece, left, top, right }) => f.x >= left && f.x <= right && piece.catches(f.x - left, f.y - top, y - top, f.size * 0.1))
      // closer ones move more as the page is scrolled, so it has depth
      f.y = y - scrolled * (0.1 + f.near * 0.42)
      if (f.x < -50) f.x += width + 100
      else if (f.x > width + 50) f.x -= width + 100
      if (landed || f.y > height + 20) Object.assign(f, fresh("top"))
      else if (scrolled > 0 && f.y < -70 && y >= -70) f.y = height + 15 // scrolled down past it: more comes up from below
    }
    for (let i = powder.length - 1; i >= 0; i--) {
      const p = powder[i]
      p.life -= dt
      if (p.life <= 0) powder.splice(i, 1)
      p.vy += 330 * dt
      p.vx *= Math.exp(-dt * 2)
      p.x += p.vx * dt
      p.y += p.vy * dt
    }
  }

  const sky = {
    canvas,
    look() {
      const [near, far, ...flake] = ["--snow-bank", "--snow-bank-far", "--snow-flake", "--snow-flake-shadow"].map((name) => css.getPropertyValue(name).trim())
      if (flake[0] && flake.join() !== colours) art = pictures(...flake)
      colours = flake.join()
      banks = [near, far]
      canvas.hidden = !flake[0] // (without snow.css there is nothing to draw it with, and it would be in the way)
    },
    set(want) {
      on = want
      if (on) fill("above")
    },
    /** A moment passes. True while there is more to come. */
    move(dt, here) {
      if (canvas.hidden) return false
      layout()
      const scrolled = page === scroller ? page.scrollTop - scrollTop : 0
      page = scroller
      scrollTop = page.scrollTop
      const end = page.scrollHeight - page.clientHeight
      const soon = (rate) => (still ? 1 : 1 - Math.exp(-dt * rate))
      read += ((end > 0 ? clamp(scrollTop / end, 0, 1) : 0) - read) * soon(5)
      level += ((on ? 1 : 0) - level) * soon(2.4)
      t += dt
      if (!still) fall(dt, here, scrolled)
      draw()
      const more = on || level > 0.01 || powder.length > 0
      if (!more) flakes.length = 0
      return more
    },
    /** Less motion has been asked for, or not any more: a picture needs fewer flakes. */
    calm() {
      powder.length = 0
      fill("above")
    },
  }

  const onPointer = (e) => {
    if (e.pointerType !== "mouse" && e.pointerType !== "pen") return // a finger is scrolling, not brushing
    const now = performance.now()
    const dt = Math.max(8, now - pointer.at)
    // how fast it is going, in pixels a second, smoothed a little
    const k = dt > 120 ? 0 : 0.6
    const speed = (was, by) => clamp(was * k + ((by * 1000) / dt) * (dt > 120 ? 0 : 0.4), -1600, 1600)
    pointer.vx = speed(pointer.vx, e.clientX - pointer.x)
    pointer.vy = speed(pointer.vy, e.clientY - pointer.y)
    pointer.x = e.clientX
    pointer.y = e.clientY
    pointer.at = now
  }
  if (brush) window.addEventListener("pointermove", onPointer, { passive: true })
  const leave = join(skies, sky)
  canvas.check = check // so that it can be asked from the console, in an app that is bundled: document.querySelector(".snow-sky").check()
  return {
    stop() {
      window.removeEventListener("pointermove", onPointer)
      leave()
      canvas.width = 0
    },
  }
}

// ---------------------------------------------------------------- 6. the clock

let still = false // the visitor has asked for less motion: then it is a picture of snow, and nothing moves
let stale = true // the colours have to be read again
let frame = 0, last = 0
let close = null // puts away what `open` has set up
let eye = null // sees which of the things that snow lies on are in view
let scroller = null // what the reader scrolls: the page itself, or in many apps an element in it that is nearly as tall
const restyled = new Set() // who wants to know when the page has other styles

/** Something to look after: the first one starts the clock, and when the last one has gone everything is put away. */
function join(all, one) {
  close ??= open()
  all.add(one)
  stale = true
  // (the thing is watched, not the canvas: that is only put in its place once the thing is in view)
  if (one.el) eye.observe(one.el)
  wake()
  return () => {
    all.delete(one)
    if (one.el && ![...lying].some((p) => p.el === one.el)) eye.unobserve(one.el)
    if (lying.size || skies.size) return
    close?.()
    close = null
  }
}

function wake() {
  if (!frame && !document.hidden) frame = requestAnimationFrame(tick)
}

function tick(now) {
  frame = 0
  const took = (now - last) / 1000
  last = now
  if (now > 5000 && took < 0.2) keepUp(took) // (not while the page is still loading, or after a sleep)
  if (stale) look()
  const dt = still ? 0 : clamp(took, 0, 0.05)
  const here = [...lying].map((p) => p.place()).filter(Boolean)
  let more = false
  for (const sky of skies) more = sky.move(dt, here) || more
  for (const { piece } of here) more = piece.settle(dt, now) || more
  if (more && !still) wake()
}

let sharp = 2 // the most pixels to a point that what falls is drawn with
let run = 0, spent = 0 // a run of frames, and how long they took together
let sharply = 0 // how long a run took when it was still drawn sharply, if that was too long; -1 when the matter is settled

/**
 * A machine that cannot keep up gets what falls drawn more coarsely. If that makes it no faster, the snow was not to blame (a
 * phone that saves its battery gives 30 frames a second, whatever there is to draw), and it is drawn sharply again, for good.
 */
function keepUp(took) {
  spent += took
  if (++run < 60) return
  if (!sharply && spent > 60 * 0.028) {
    sharp = 1
    sharply = spent
  } else if (sharply > 0) {
    if (spent > sharply * 0.85) sharp = 2
    sharply = -1
  }
  run = spent = 0
}

/** Read the colours again. By night it has others, and only the page itself can say whether its ground is dark. */
function look() {
  stale = false
  document.documentElement.toggleAttribute("data-snow-night", dark())
  skies.forEach((s) => s.look())
  lying.forEach((p) => p.look())
}

/** Has the page a dark ground? Its background says so; one that has none (a picture, a gradient) has light words. */
function dark() {
  for (const el of [document.body, document.documentElement]) {
    const [r, g, b, a] = rgba(getComputedStyle(el).backgroundColor)
    if (a > 0.5) return light([r, g, b]) < 0.18
  }
  return light(rgba(getComputedStyle(document.body).color)) > 0.4
}

/** One colour with some of another in it. */
function mix(a, b, much) {
  const from = rgba(a), to = rgba(b)
  return `rgb(${[0, 1, 2].map((i) => Math.round(from[i] + (to[i] - from[i]) * much))})`
}

/** Can one colour hardly be told from the other? (Words that are see-through are filled with something else.) */
const alike = (a, b) => rgba(a)[3] > 0.5 && contrast(rgba(a), rgba(b)) < 1.4

let drop = null
/** Any colour that CSS knows, as [red, green, blue, 0 to 1]. */
function rgba(colour) {
  const plain = /^rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)$/.exec(colour)
  if (plain) return [+plain[1], +plain[2], +plain[3], +(plain[4] ?? 1)]
  if (!drop) {
    drop = document.createElement("canvas").getContext("2d", { willReadFrequently: true })
    drop.canvas.width = drop.canvas.height = 1
  }
  drop.clearRect(0, 0, 1, 1)
  drop.fillStyle = "#000"
  drop.fillStyle = colour
  drop.fillRect(0, 0, 1, 1)
  const [r, g, b, a] = drop.getImageData(0, 0, 1, 1).data
  return [r, g, b, a / 255]
}

/** How light it is, from 0 to 1, as the eye sees it (the relative luminance of WCAG). */
function light(colour) {
  const [r, g, b] = colour.map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** How well one colour can be told from another: 1 is not at all, 21 is black on white (the contrast ratio of WCAG). */
function contrast(a, b) {
  const [x, y] = [light(a), light(b)]
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

/** Listen to what the page and the visitor do. Returns the way to stop. */
function open() {
  const root = document.documentElement, body = document.body
  const off = new AbortController()
  const on = (target, type, tell, capture = false) => target.addEventListener(type, tell, { signal: off.signal, passive: true, capture })
  const again = () => {
    stale = true
    wake()
  }

  const motion = matchMedia("(prefers-reduced-motion: reduce)")
  still = motion.matches
  on(motion, "change", () => {
    still = motion.matches
    skies.forEach((s) => s.calm())
    wake()
  })

  // the theme: whatever changes on <html> or <body>, or the system's own
  const theme = new MutationObserver((changes) => {
    if (changes.some((c) => c.attributeName !== "style")) holding.forEach(relative)
    again()
  })
  for (const el of [root, body]) theme.observe(el, { attributes: true })
  on(matchMedia("(prefers-color-scheme: dark)"), "change", again)
  on(document, "transitionend", (e) => (e.target === root || e.target === body) && again())

  // other styles altogether: a stylesheet has come late or has been changed for another, or the window has another width
  const restyle = () => {
    holding.forEach(relative)
    restyled.forEach((tell) => tell())
    lying.forEach((p) => p.lay())
    again()
  }
  const width = () => [window.innerWidth, window.devicePixelRatio].join()
  let was = width(), later = 0
  on(document, "load", (e) => e.target.matches?.(SHEETS) && restyle(), true)
  on(window, "resize", () => {
    wake()
    if (width() === was) return // (only the address bar of a phone, that comes and goes)
    was = width()
    clearTimeout(later)
    later = setTimeout(restyle, 200)
  })
  scroller = document.scrollingElement ?? root
  on(document, "scroll", ({ target }) => {
    if (target === document) scroller = document.scrollingElement ?? root
    else if (target.clientHeight > window.innerHeight * 0.6) scroller = target
    wake()
  }, true)
  on(document, "visibilitychange", wake)
  const forget = weather.subscribe((snowing) => {
    root.toggleAttribute("data-snowing", snowing)
    skies.forEach((s) => s.set(snowing))
    lying.forEach((p) => p.cover(snowing))
    wake()
  })
  root.toggleAttribute("data-snowing", weather.snowing()) // for whatever else comes and goes with it: a hat, a string of lights

  eye = new IntersectionObserver(
    (seen) => {
      for (const { target, isIntersecting } of seen) for (const p of lying) if (p.el === target) p.seen = isIntersecting
      wake()
    },
    { rootMargin: "25% 0px" },
  )

  return () => {
    off.abort()
    theme.disconnect()
    eye.disconnect()
    forget()
    clearTimeout(later)
    cancelAnimationFrame(frame)
    frame = 0
    inks.clear()
    for (const name of ["data-snowing", "data-snow-night"]) root.removeAttribute(name)
  }
}

// ---------------------------------------------------------------- 7. letItSnow

// elements that cannot have a canvas in them, or would not show it
const SHUT = "img, picture, video, audio, canvas, svg, svg *, iframe, object, embed, input, textarea, select, progress, meter, hr, br, table, thead, tbody, tfoot, tr, details"

/** Does it cut off what reaches over its top edge? (Not <html> and <body>: what they cut off is cut off by the window.) */
function clips(el) {
  if (el === document.body || el === document.documentElement) return false
  const css = getComputedStyle(el)
  if (css.display === "inline") return false
  return css.overflowY !== "visible" || css.clipPath !== "none" || /paint|content|strict/.test(css.contain) || css.contentVisibility === "auto" || (css.maskImage ?? "none") !== "none"
}

/** Can it be made to hold a canvas and nothing in it moves? Not if there is something in it that is placed by a box further out. */
function canHold(el) {
  if (getComputedStyle(el).position !== "static") return true
  return ![...el.querySelectorAll("*")].some((e) => !el.contains(e.offsetParent) && getComputedStyle(e).position === "absolute")
}

/**
 * What the canvas is put into: the thing itself, or, if that cannot have children or would cut the snow off, the nearest
 * thing round it that can and does not.
 */
function placeFor(el, above, outside = el.matches(SHUT) || clips(el) || !canHold(el)) {
  if (!outside) return el
  const { top } = el.getBoundingClientRect()
  let place = el.parentElement
  for (; place !== document.body; place = place.parentElement) {
    if (place.matches(SHUT) || !canHold(place)) continue
    // one that clips will do if there is room in it. And one that has more in it than it shows, a carousel or a list that
    // scrolls, must not be left: the snow has to go out of sight together with the thing
    if (!clips(place) || top - place.getBoundingClientRect().top >= above) break
    if (place.scrollHeight > place.clientHeight + 1 || place.scrollWidth > place.clientWidth + 1) break
  }
  return place
}

/**
 * Put the canvases in. Nothing on the page may move because of that, and a rule like `p:last-child { margin: 0 }` does
 * notice one more child. Where something has moved, another spot is tried.
 */
function slipIn(caps) {
  const spots = [
    ({ place, canvas }) => place.append(canvas),
    ({ place, canvas }) => place.prepend(canvas),
    ({ place, canvas }) => place.children[1]?.after(canvas), // after the first of the others: it is at the front now
    (cap) => (cap.place = placeFor(cap.el, cap.above, (cap.outside = true))).append(cap.canvas),
  ]
  const near = caps.map(({ el, place }) => [el, place, place.firstElementChild, place.lastElementChild])
  const at = (cap) => JSON.stringify(near[caps.indexOf(cap)].map((e) => e?.getBoundingClientRect()))
  // all of them at once: on most pages nothing moves, and then the page is laid out only once more
  const was = caps.map(at)
  caps.forEach(spots[0])
  if (caps.every((cap, i) => at(cap) === was[i])) return
  caps.forEach((cap) => cap.canvas.remove())
  for (const cap of caps) {
    const before = at(cap)
    spots.some((put) => (put(cap), at(cap) === before))
  }
}

const SHEETS = 'link[rel~="stylesheet"]'
/** Has the page the stylesheets that it has asked for? They say what clips and what is placed, and Safari runs a module before they are there. */
const styled = () => document.readyState === "complete" || [...document.querySelectorAll(SHEETS)].every((link) => link.sheet || link.disabled || !matchMedia(link.media).matches)

const HERE = Symbol.for("let-it-snow") // the one that is running is kept on the window: a hot reload has a new module, but the same window
let buttons = "[data-snow-switch]" // the switches that it was told of last, for `check`

/**
 * The whole of it, for most pages. Calling it again replaces the one before.
 *
 *   on        what it lies on. An element can say how deep, data-snow="18", or that it lies on its letters, data-snow="letters"
 *   switches  the buttons or checkboxes that stop it and start it again
 *   deep      how deep it lies, in pixels
 *   amount    how much falls: 1 is calm, 2 is a lot
 *   bank      the snow along the foot of the window, which rises as the page is read
 *   brush     whether the pointer brushes it off
 *   remember  the name in localStorage under which the visitor's choice is kept; null: it is not kept
 */
export function letItSnow({ on = "[data-snow]", switches = "[data-snow-switch]", deep = 13, amount = 1, bank = true, brush = true, remember = "snow" } = {}) {
  if (typeof document === "undefined") return { snowing: true, set() {}, toggle() {}, subscribe: () => () => {}, look() {}, stop() {} }
  window[HERE]?.stop()
  buttons = switches
  if (remember !== key) {
    key = remember
    snowing = null
  }
  const caps = new Map() // what snow lies on: the element, and what has been done for it
  const pressed = new Map() // the switches, and what they said before
  const sky = canvasFor("snow-sky")
  let fall = null
  let count = 0
  let queued = 0

  const cover = (el) => {
    const said = el.getAttribute("data-snow") ?? ""
    const number = parseFloat(said.replace(/[^\d.]+/g, ""))
    const letters = said.includes("letters")
    const depth = number >= 0 ? number : letters ? undefined : deep
    const above = (depth ?? parseFloat(getComputedStyle(el).fontSize) * 0.16) * 1.1
    return { el, said, letters, depth, above, place: placeFor(el, above), canvas: canvasFor("snow-cap"), seed: ++count }
  }

  /** Lie on what is new, let go of what has gone, and keep the switches right. */
  const tend = () => {
    queued = 0
    for (const [el, cap] of caps) {
      if (el.isConnected && cap.canvas.isConnected && el.matches(on) && (el.getAttribute("data-snow") ?? "") === cap.said) continue
      cap.stop()
      caps.delete(el)
    }
    if (!sky.isConnected) {
      // the first time; and some routers put a new <body> in for every page
      fall?.stop()
      document.body.prepend(sky)
      fall = fallOn(sky, { amount, bank, brush })
    }
    const fresh = [...document.querySelectorAll(on)].filter((el) => !caps.has(el)).map(cover)
    if (fresh.length) slipIn(fresh)
    for (const cap of fresh) {
      const { el, canvas, place, letters, depth, seed } = cap
      if (place !== el) lift(canvas, el, place)
      const { stop } = (letters ? lieOnLetters : lieOn)(canvas, { deep: depth, seed, on: el })
      cap.stop = () => {
        stop()
        canvas.remove()
      }
      caps.set(el, cap)
    }
    press()
    wake() // (what was added may have moved the others)
  }

  /** The page has other styles: something may clip now that did not before, or the other way round. */
  const review = () => {
    for (const { el, above, outside, place, canvas } of caps.values()) {
      if (placeFor(el, above, outside) !== place) canvas.remove()
      else if (place !== el) lift(canvas, el, place)
    }
    tend() // (it looks after whatever is without its canvas)
  }

  const press = () => {
    for (const found of document.querySelectorAll(switches)) {
      if (found.dataset.snowSwitch === "own") continue // the app looks after that one itself
      const el = found.control ?? found // (of a <label>, the checkbox)
      const says = el.getAttribute("role") === "switch" ? "aria-checked" : "aria-pressed"
      if (!pressed.has(el)) pressed.set(el, [says, el.getAttribute(says)])
      if (el.type === "checkbox") el.checked = weather.snowing()
      else el.setAttribute(says, weather.snowing())
    }
  }
  const flip = ({ target }) => {
    const el = [target, ...(target.labels ?? [])].map((e) => e.closest?.(switches)).find(Boolean)
    // (a click on a <label> comes again, as one on its checkbox, and that is the one that counts)
    if (el && el.dataset.snowSwitch !== "own" && (!el.control || el.control === target)) snow.toggle()
  }

  const watcher = new MutationObserver(() => (queued ||= requestAnimationFrame(tend)))
  const waiting = new AbortController()
  const begin = () => {
    if (!document.body || !styled()) return
    waiting.abort()
    tend()
    watcher.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-snow"] })
    restyled.add(review)
  }
  const forget = weather.subscribe(press)
  document.addEventListener("click", flip, true)
  for (const [target, type] of [[document, "DOMContentLoaded"], [document, "load"], [window, "load"]]) target.addEventListener(type, begin, { capture: true, signal: waiting.signal })
  begin()

  const snow = {
    get snowing() {
      return weather.snowing()
    },
    set: weather.set,
    toggle: () => weather.set(!weather.snowing()),
    subscribe: weather.subscribe,
    /** The colours have changed in a way that it cannot see by itself: read them again. */
    look() {
      stale = true
      wake()
    },
    /** Take everything away again, and leave the page as it was. */
    stop() {
      waiting.abort()
      document.removeEventListener("click", flip, true)
      watcher.disconnect()
      restyled.delete(review)
      cancelAnimationFrame(queued)
      forget()
      caps.forEach((cap) => cap.stop())
      caps.clear()
      fall?.stop()
      sky.remove()
      pressed.forEach(([says, was], el) => (was === null ? el.removeAttribute(says) : el.setAttribute(says, was)))
      pressed.clear()
      if (window[HERE] === snow) delete window[HERE]
    },
  }
  return (window[HERE] = snow)
}

function canvasFor(className) {
  const canvas = document.createElement("canvas")
  canvas.className = className
  canvas.setAttribute("aria-hidden", "true")
  canvas.hidden = true // until there is something on it
  return canvas
}

/** A canvas that is not inside its thing has to be painted just over it, and stay put with it if that is fixed to the window. */
function lift(canvas, el, place) {
  canvas.style.zIndex = canvas.style.position = ""
  for (let e = el; e !== place; e = e.parentElement) {
    const { zIndex, position } = getComputedStyle(e)
    if (zIndex !== "auto") canvas.style.zIndex = zIndex
    if (position === "fixed") canvas.style.setProperty("position", "fixed", "important")
  }
}

// ---------------------------------------------------------------- 8. the season

/** Is it that time of the year? `from` and `to` are the first and the last day, as "month-day"; it may run over the new year. */
export function inSeason(date = new Date(), { from = "12-01", to = "01-06" } = {}) {
  const two = (n) => String(n).padStart(2, "0")
  const day = `${two(date.getMonth() + 1)}-${two(date.getDate())}`
  return from <= to ? from <= day && day <= to : from <= day || day <= to
}

// ---------------------------------------------------------------- 9. check

/**
 * Is it set up right? For whoever puts it on a site: run it in the page, by day and by night, and read what comes back.
 * Every finding is { level: "error" or "warn", what, fix, element }. A page that is in order gives an empty list.
 */
export function check() {
  const found = []
  const say = (level, what, fix, element) => found.push({ level, what, fix, ...(element && { element }) })
  const sky = [...skies][0]?.canvas
  const caps = [...lying].filter((p) => p.el.isConnected)

  if (!getComputedStyle(sky ?? document.body).getPropertyValue("--snow")) {
    say("error", "snow.css is not loaded, so the snow has no colours and is not drawn.", 'Link it in the page, <link rel="stylesheet" href="snow.css">, or import it where the app imports its own global styles.')
    return found
  }
  if (document.querySelector(":modal")) {
    say("warn", "A dialog is open and lies over the page, so nothing can be said about the snow.", "Close it, and check again.")
    return found
  }
  if (!weather.snowing()) say("warn", "It is switched off: somebody pressed the switch in this browser, and that is remembered.", "Press the switch again, or run weather.set(true), and check once more.")

  // While it looks, the pointer hits everything (so that the browser can be asked what is painted over what) and no
  // colour takes its time to change
  const sheet = new CSSStyleSheet()
  sheet.replaceSync("*, ::before, ::after { pointer-events: auto !important; transition: none !important }")
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]
  try {
    if (document.querySelectorAll(".snow-sky").length > 1) say("error", "It snows twice: there is more than one canvas for it on the page.", "Call letItSnow() or put in <Snow />, one of them, and once.")
    if (sky) checkSky(sky, say)
    else say("error", "Nothing falls: there is no canvas for it on the page.", "Call letItSnow() once. In React, put <Snow /> first in <body>.")
    checkCaps(caps, say)
    checkBars(caps, say)
    checkColours(sky, caps, say)
    inOtherTheme((name) => checkColours(sky, caps, say, `In the ${name} theme, `))
    checkWidth(caps, sheet, say)
  } finally {
    document.adoptedStyleSheets = document.adoptedStyleSheets.filter((s) => s !== sheet)
  }

  if (!document.querySelector(`[data-snow-switch], ${buttons}`))
    say("error", "There is no switch, so the visitor cannot stop the snow.", 'Put a button in the menu or at the foot of the page: <button type="button" data-snow-switch aria-label="Snow">. If a button of your own calls weather.set(), give it data-snow-switch="own".')
  return found
}

/** What to call an element in a sentence: div#root.app */
const nameOf = (el) => el.localName + (el.id && `#${el.id}`) + [...el.classList].slice(0, 3).map((c) => `.${c}`).join("")
const listOf = (els) => {
  const names = [...new Set(els.map(nameOf))]
  return names.slice(0, 3).join(", ") + (names.length > 3 ? ` and ${names.length - 3} more` : "")
}

/** Does an element paint something that nothing shows through? */
function paints(el) {
  const css = getComputedStyle(el)
  if (css.visibility !== "visible" || css.opacity < 0.9 || el.matches(".snow-sky, .snow-cap")) return false
  if (el === document.documentElement) return false
  // the background of <body> is the ground of the whole page, unless <html> has one of its own
  if (el === document.body && !background(document.documentElement)) return false
  return el.matches("img, video, iframe") || background(el)
}
function background(el) {
  const { backgroundColor, backgroundImage } = getComputedStyle(el)
  return rgba(backgroundColor)[3] > 0.9 || (backgroundImage !== "none" && !/transparent|rgba\(|\/ 0/.test(backgroundImage))
}

/** Can the falling snow be seen, or does something lie over it? */
function checkSky(sky, say) {
  const box = sky.getBoundingClientRect()
  const { innerWidth: w, innerHeight: h } = window
  if (box.width < w - 24 || box.height < h - 1 || Math.abs(box.top) > 1) {
    let holds = sky.parentElement
    const moved = (el) => ["transform", "translate", "scale", "rotate", "filter", "backdropFilter", "perspective"].some((p) => (getComputedStyle(el)[p] ?? "none") !== "none") || /paint|layout|content|strict/.test(getComputedStyle(el).contain)
    while (holds && !moved(holds)) holds = holds.parentElement
    say("error", `The canvas that the snow falls on does not cover the window${holds ? `, because ${nameOf(holds)} has a transform, a filter or containment and so holds it in` : ""}.`, "It belongs directly in <body>, before everything else.", holds ?? sky)
    return
  }
  // at some points of the window, everything that is there, from the top down as far as the sky
  const over = new Map()
  let points = 0, hidden = 0
  for (let x = 0.5; x < 12; x++)
    for (let y = 0.5; y < 8; y++) {
      const there = document.elementsFromPoint((x / 12) * w, (y / 8) * h)
      const walls = there.slice(0, there.indexOf(sky)).filter(paints)
      points++
      if (walls.length) hidden++
      for (const el of walls) over.set(el, (over.get(el) ?? 0) + 1)
    }
  const walls = [...over].filter(([, n]) => n > points / 2).map(([el]) => el)
  // what goes away when the page is scrolled is a part of it with a ground of its own, and not the ground of all of it
  const view = whatScrolls()
  const length = view.scrollHeight
  const passes = (el) => length > h * 1.5 && view.contains(el) && el !== view && el !== document.body && el.offsetHeight < length * 0.6 && getComputedStyle(el).position !== "fixed"
  const grounds = walls.filter((el) => !passes(el))
  if (hidden > points * 0.8 && grounds.length) {
    say(
      "error",
      `The falling snow is hidden: ${listOf(grounds)} ${grounds.length > 1 ? "paint" : "paints"} a background over it.`,
      grounds.includes(document.body) ? "<html> and <body> both have a background, so that of <body> lies over the sky. Give only one of them a background." : `Take the background off (background: transparent) and give the colour to <body>, which is under the sky.`,
      grounds[0],
    )
  } else if (hidden > points * 0.8 && walls.length) {
    say("warn", `Here the falling snow is hidden by the background of ${listOf(walls)}. Further down the page it can be seen.`, "If that is a colour or a picture that people know the page by, leave it: the snow that lies on things is there all the same. Otherwise make it transparent, and the snow falls there too.", walls[0])
  } else if (hidden > points * 0.8) say("warn", "Hardly any of the falling snow can be seen: other things cover the window almost completely.", "Leave some of the ground free between them, or make the largest one see-through.", [...over].sort((a, b) => b[1] - a[1])[0][0])
  else {
    // and further down, what goes from one side to the other (a card on a phone leaves a little room beside it)
    const top = view === document.scrollingElement ? 0 : view.getBoundingClientRect().top
    const at = (y) => y - top + view.scrollTop
    const bands = [...view.querySelectorAll("body *")]
      .filter((el) => el.offsetWidth > view.clientWidth * 0.97 && el.offsetHeight > 100 && getComputedStyle(el).position !== "fixed" && !(getComputedStyle(el).zIndex < 0) && paints(el))
      .map((el) => ({ el, from: at(el.getBoundingClientRect().top), to: at(el.getBoundingClientRect().bottom) }))
      .sort((a, b) => a.from - b.from)
    let covered = 0, reached = 0
    for (const { from, to } of bands) {
      covered += Math.max(0, to - Math.max(from, reached))
      reached = Math.max(reached, to)
    }
    if (covered > length * 0.5) say("warn", `Over ${Math.round((covered / length) * 100)}% of the length of the page the falling snow is hidden, by the background of ${listOf(bands.map((b) => b.el))}.`, "Let the ground of <body> show there (background: transparent), or leave it so if you like it that way.", bands[0].el)
  }
}

/** What the reader will scroll, asked before anybody has: the page, or in many apps an element in it that is nearly as tall. */
function whatScrolls() {
  const long = (el) => el.scrollHeight > el.clientHeight + 40
  const page = document.scrollingElement ?? document.documentElement
  if (long(page)) return page
  const inner = [...document.querySelectorAll("body *")].filter((el) => el.clientHeight > window.innerHeight * 0.6 && long(el) && /auto|scroll/.test(getComputedStyle(el).overflowY))
  return inner.sort((a, b) => b.scrollHeight - a.scrollHeight)[0] ?? page
}

/** Is the snow that lies on things all there? */
function checkCaps(caps, say) {
  if (!caps.length) say("warn", "Snow lies on nothing.", "Put data-snow on three to eight things with a clear top edge: the menu, the main cards, a button. On a heading, data-snow=\"letters\".")
  if (caps.length > 30) say("warn", `Snow lies on ${caps.length} things. That is a lot to draw, and to look at.`, "Choose three to eight: the menu, the main cards, the heading.")
  for (const { el, canvas, above, letters } of caps) {
    const box = el.getBoundingClientRect()
    const css = getComputedStyle(el)
    if (box.width < 1 || box.height < 1) {
      say("warn", `${nameOf(el)} is to have snow, but it has no size.`, "It is hidden, or empty, or not laid out yet. If it is only hidden on a window of this size, leave it so.", el)
      continue
    }
    if (letters ? parseFloat(css.fontSize) < 28 : box.width < 40) say("warn", `${nameOf(el)} is too small for snow to show on it (${letters ? `letters of ${css.fontSize}` : `${Math.round(box.width)}px wide`}).`, letters ? "Letters should be 28px or larger." : "Choose something wider than 40px.", el)
    if (getComputedStyle(canvas).display === "none") continue // a stylesheet hides it, on a window of this size
    // the top of the snow, against the edge of everything round it that clips
    const top = canvas.getBoundingClientRect().top + above * 0.35
    for (let e = canvas.parentElement; e; e = e.parentElement) {
      if (!clips(e) || top - (e.getBoundingClientRect().top + e.clientTop) + e.scrollTop > 0) continue
      say("error", `The snow on ${nameOf(el)} is cut off by ${nameOf(e)}, which clips what is in it (overflow: ${getComputedStyle(e).overflowY}).`, e === el ? "Take the overflow off it, or put the canvas in a box round it that has the same corners and does not clip." : `Put the snow on ${nameOf(e)} instead, or give that ${above}px of padding at the top.`, e)
      break
    }
    if (css.position === "sticky" && canvas.parentElement !== el) say("warn", `The snow on ${nameOf(el)} trails a little when the page is scrolled: that sticks to the window, but it clips, so its snow cannot be inside it.`, "Take the overflow off it.", el)
    const pinned = /fixed|sticky/.test(css.position)
    if (box.top + (pinned ? 0 : window.scrollY) < above * 0.35 && (pinned || !insideScroller(el))) say("warn", `The snow on ${nameOf(el)} is out of sight: it is at the very top of the window.`, "Leave a little room over it (a menu that floats 10px from the top), or let the snow lie on something else.", el)
  }
}
/** What sticks to the window has to stay over the snow that slides along under it. */
function checkBars(caps, say) {
  for (const bar of document.querySelectorAll("body *")) {
    const { position, zIndex } = getComputedStyle(bar)
    // (what is large, or behind everything, is a background)
    if (!/sticky|fixed/.test(position) || zIndex < 0 || !bar.offsetHeight || bar.offsetHeight > window.innerHeight / 2 || bar.matches(".snow-cap")) continue
    let over = false
    for (let e = bar; e && !over; e = e.parentElement) over = getComputedStyle(e).zIndex > 1
    const under = caps.find(({ el, canvas }) => !bar.contains(el) && canvas.offsetWidth)
    if (!over && under) say("error", `${nameOf(under.el)} slides over ${nameOf(bar)} when the page is scrolled: that sticks to the window, but has no z-index.`, "Give it one, such as z-index: 10.", bar)
  }
}

const insideScroller = (el) => {
  for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) if (e.scrollTop > 0) return true
  return false
}

/** Can the page be scrolled sideways, and could it not without the snow? */
function checkWidth(caps, sheet, say) {
  const wide = () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  const right = ({ canvas }) => canvas.getBoundingClientRect().right
  const [furthest] = [...caps].sort((a, b) => right(b) - right(a))
  const now = wide()
  sheet.replaceSync(".snow-cap { display: none !important }")
  const more = now - wide()
  if (more > 0) say("error", `The page can be scrolled ${more}px sideways because of the snow on ${nameOf(furthest.el)}.`, "Give that element a little room at the right, or put overflow-x: clip on <body>.", furthest.el)
}

/** The colour behind an element. Null if it is a picture or a gradient: nobody can say from here. */
function groundOf(el) {
  for (let e = el; e; e = e.parentElement) {
    const css = getComputedStyle(e)
    const colour = rgba(css.backgroundColor)
    if (css.backgroundImage !== "none") return null
    if (colour[3] > 0.9) return colour
  }
  return dark() ? [18, 18, 18] : [255, 255, 255]
}
const hex = (colour) => `#${colour.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`

/** Does the snow show against what is behind it? */
function checkColours(sky, caps, say, when = "") {
  const Say = (level, what, ...more) => say(level, when ? when + what : what[0].toUpperCase() + what.slice(1), ...more)
  const token = (canvas, name) => rgba(getComputedStyle(canvas).getPropertyValue(name).trim())
  const advice = (ground, names) => (light(ground.slice(0, 3)) > 0.4 ? "Give the ground a tint (#e6eff6 is a good winter sky), or give the snow a colour that shows on it" : "Give the snow a lighter colour") + `, with ${names}.`
  const ground = groundOf(document.body)
  if (sky && ground) {
    // white flakes show on a pale page by the soft shadow round them, which is about half as strong as its colour
    const flake = token(sky, "--snow-flake"), shadow = token(sky, "--snow-flake-shadow")
    const round = ground.map((v, i) => v + (shadow[i] - v) * shadow[3] * 0.45)
    const best = Math.max(contrast(flake, ground), contrast(round.slice(0, 3), ground))
    if (best < 1.15) Say("error", `the falling snow cannot be seen: ${hex(flake)} on ${hex(ground)}.`, advice(ground, "--snow-flake and --snow-flake-shadow"))
  }
  const behind = ({ el, canvas, letters }) => groundOf(canvas.parentElement === el && !letters ? el.parentElement : canvas.parentElement)
  const lost = caps.filter((c) => c.el.offsetWidth !== 0 && behind(c) && contrast(token(c.canvas, "--snow"), behind(c)) < 1.1)
  if (lost.length) Say("warn", `the snow on ${listOf(lost.map((c) => c.el))} can hardly be seen: ${hex(token(lost[0].canvas, "--snow"))} on ${hex(behind(lost[0]))}.`, advice(behind(lost[0]), "--snow and --snow-shade"), lost[0].el)
}

/**
 * Look at the page in its other theme, if that hangs on a class or an attribute, and put it back. It is over before the
 * browser paints, so nobody sees it.
 */
function inOtherTheme(look) {
  const root = document.documentElement
  const [now, other] = dark() ? ["dark", "light"] : ["light", "dark"]
  const names = ["class", "data-theme", "data-mode", "data-bs-theme"]
  const words = (el, name) => (el.getAttribute(name) ?? "").split(/\s+/)
  // the page says which one it is in, or its stylesheets say how the other one is called
  let place = [root, document.body].flatMap((el) => names.map((name) => ({ el, name }))).find(({ el, name }) => words(el, name).includes(now))
  if (!place) {
    const all = (rules) => [...rules].flatMap((r) => [r, ...(r.cssRules ? all(r.cssRules) : [])])
    const read = (s) => {
      try {
        return all(s.cssRules)
      } catch {
        return [] // a stylesheet from another site may not be read
      }
    }
    const selectors = [...document.styleSheets].flatMap(read).filter((r) => r.selectorText && !r.cssText.includes("--snow-flake")).map((r) => r.selectorText).join("\n")
    const name = names.find((n) => (n === "class" ? new RegExp(`\\.${other}(?![\\w\\\\-])`) : new RegExp(`\\[${n}=["']?${other}`)).test(selectors))
    if (name) place = { el: root, name }
  }
  if (!place) return
  const { el, name } = place
  const was = el.getAttribute(name)
  const night = root.hasAttribute("data-snow-night")
  el.setAttribute(name, name === "class" ? [...words(el, name).filter((w) => w && w !== now), other].join(" ") : other)
  root.toggleAttribute("data-snow-night", dark())
  look(other)
  if (was === null) el.removeAttribute(name)
  else el.setAttribute(name, was)
  root.toggleAttribute("data-snow-night", night)
  void document.body.offsetHeight // (settled before transitions are allowed again)
}
