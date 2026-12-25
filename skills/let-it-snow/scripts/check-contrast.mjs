#!/usr/bin/env node
// Can the words still be read on the winter colours, and can the snow be seen? `--help` says how to ask.
// Node 18 or newer, nothing to install.
import { readFileSync } from "node:fs"

const NEEDS = { text: 4.5, large: 3, snow: 1.15, shade: 1.4 }

const HELP = `Can the words still be read, and can the snow be seen? The contrast of pairs of colours, counted the way WCAG does.

  node check-contrast.mjs "#10202e on #e6eff6" "white on #17563f large"
  node check-contrast.mjs palette.json
  node check-contrast.mjs "oklch(0.945 0.013 241)"

A PAIR is "this on that", and after it what it needs:
  text   ${NEEDS.text}    words. This is what it takes if you say nothing
  large  ${NEEDS.large}      words from 24px, or from 19px in bold; icons; the edge of a field or a button
  snow   ${NEEDS.snow}   snow, falling or lying, on what is behind it
  shade  ${NEEDS.shade}    the shade of the snow (--snow-shade) on the thing that it lies on
  or a number of your own: "ink on ground 7"

A COLOUR BY ITSELF is written out in every notation, to paste into the app in the one that it uses.

A FILE gives the colours of each theme a name, and lists the pairs. Every pair is checked in every theme:
  {
    "day":   { "ground": "#e6eff6", "card": "#ffffff", "ink": "#10202e", "snow": "#ffffff", "shade": "#bdd2e2" },
    "night": { "ground": "#0e1827", "card": "#17263a", "ink": "#eaf1f8", "snow": "#e6eef7", "shade": "#8ea6c0" },
    "pairs": ["ink on ground", "ink on card", "snow on ground snow", "shade on card shade"]
  }

It reads #rgb, #rrggbb, #rrggbbaa, rgb(), hsl(), oklch(), oklab(), white, black, and the bare numbers that shadcn/ui and
Tailwind keep in variables: "206 47% 93%", "230 239 246". What is see-through is laid over what is behind it; if that is
see-through as well, say what is behind that: "ink on glass on ground".

It ends with 0 if every pair will do, with 1 if one will not, and with 2 if it could not read what you gave it.`

/** Something in what it was given that it cannot make sense of. */
class Unclear extends Error {}

// ---------------------------------------------------------------- colours: [red, green, blue], each from 0 to 1

const straight = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4) // as stored, to an amount of light
const stored = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)
const clamp = (v) => Math.min(1, Math.max(0, v))

function fromOklab(L, a, b) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]
}
/** How light, how colourful, and which hue. What a screen cannot show is made less colourful until it can. */
function fromOklch(L, C, H) {
  const at = (c) => fromOklab(L, c * Math.cos((H * Math.PI) / 180), c * Math.sin((H * Math.PI) / 180))
  const shows = (c) => at(c).every((v) => v > -0.0005 && v < 1.0005)
  let low = 0, high = C
  if (!shows(C)) {
    for (let i = 0; i < 20; i++) shows((low + high) / 2) ? (low = (low + high) / 2) : (high = (low + high) / 2)
    C = low
  }
  return at(C).map((v) => clamp(stored(clamp(v))))
}
function toOklch(rgb) {
  const [r, g, b] = rgb.map(straight)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(A, B), ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360]
}
function fromHsl(h, s, l) {
  const at = (n) => l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(((n + h / 30) % 12) - 3, 9 - ((n + h / 30) % 12), 1))
  return [at(0), at(8), at(4)]
}
function toHsl([r, g, b]) {
  const most = Math.max(r, g, b), least = Math.min(r, g, b), d = most - least, l = (most + least) / 2
  const h = !d ? 0 : most === r ? ((g - b) / d + 6) % 6 : most === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [h * 60, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l]
}

/** Read a colour in any of the notations that the help names. Null if it is none of them. */
function read(text) {
  const said = String(text).trim().toLowerCase()
  const word = { white: "#fff", black: "#000", transparent: "#0000" }[said]
  if (word) return read(word)
  if (said.startsWith("#")) {
    if (!/^#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/.test(said)) return null
    const digits = said.length < 6 ? [...said.slice(1)].map((c) => c + c) : said.slice(1).match(/../g)
    const [r, g, b, a = 1] = digits.map((c) => parseInt(c, 16) / 255)
    return { rgb: [r, g, b], a }
  }
  const [, name, inside] = /^(rgb|hsl|oklch|oklab)a?\((.+)\)$/.exec(said) ?? [, "", said]
  const parts = inside.trim().split(/\s*[\s,/]\s*/)
  if (parts.length < 3 || parts.length > 4 || !parts.every((p) => /^(none|[-+]?(\d+\.?\d*|\.\d+)(%|deg)?)$/.test(p))) return null
  // a percentage is that much of the whole
  const n = (i, whole) => (parts[i] === "none" ? 0 : parts[i].endsWith("%") ? (parseFloat(parts[i]) / 100) * whole : parseFloat(parts[i]))
  const kind = name || (parts[1].endsWith("%") ? "hsl" : "rgb")
  const rgb =
    kind === "rgb" ? [0, 1, 2].map((i) => clamp(n(i, 255) / 255))
    : kind === "hsl" ? fromHsl(((n(0, 360) % 360) + 360) % 360, clamp(n(1, 100) / 100), clamp(n(2, 100) / 100))
    : kind === "oklch" ? fromOklch(clamp(n(0, 1)), Math.max(0, n(1, 0.4)), n(2, 360))
    : fromOklab(clamp(n(0, 1)), n(1, 0.4), n(2, 0.4)).map((v) => clamp(stored(clamp(v))))
  return { rgb, a: parts[3] ? clamp(n(3, 1)) : 1 }
}

const eight = (rgb) => rgb.map((v) => Math.round(v * 255) / 255) // what a screen gets: 256 steps
const hex = (rgb) => `#${rgb.map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("")}`
const over = (top, under) => eight(top.rgb.map((v, i) => v * top.a + under[i] * (1 - top.a)))
const light = (rgb) => { const [r, g, b] = rgb.map(straight); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
function contrast(a, b) {
  const [x, y] = [light(a), light(b)]
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

/** The nearest colour of the same hue that does stand out enough from another, or null. */
function nearest(rgb, other, needs) {
  const [L, C, H] = toOklch(rgb)
  for (let d = 0; d <= 1; d += 0.0025)
    for (const l of [L - d, L + d]) {
      const now = l >= 0 && l <= 1 && eight(fromOklch(l, C, H))
      if (now && contrast(now, other) >= needs) return { rgb: now, d }
    }
  return null
}

// ---------------------------------------------------------------- pairs

/** "ink on card large", or "ink on glass on ground": the colours from the front to the back, and what the pair needs. */
function pairOf(text, colours = {}) {
  const known = (name) => (Object.hasOwn(colours, name) ? read(colours[name]) : read(name))
  const names = text.trim().split(/\s+on\s+/)
  if (names.length < 2) throw new Unclear(`"${text}" is not a pair. Write it as "ink on ground".`)
  let needs = "text"
  // the last word may say what it needs, unless it belongs to the colour ("230 239 246")
  const [, name, last] = /^(.*\S)\s+(\S+)$/.exec(names.at(-1)) ?? []
  if (name && !known(names.at(-1)) && (Object.hasOwn(NEEDS, last) || +last >= 1)) {
    names[names.length - 1] = name
    needs = last
  }
  const seen = names.map((name) => {
    if (known(name)) return { name, ...known(name) }
    throw new Unclear(Object.hasOwn(colours, name) ? `"${colours[name]}", for ${name}, is no colour that can be read here. Write it as #rrggbb.` : `"${name}" is no name in the list, and no colour that can be read here.`)
  })
  const ground = seen.at(-1)
  if (ground.a < 1) throw new Unclear(`${ground.name} is see-through. Say what is behind it too: "... on ${ground.name} on ground".`)
  // everything in between is laid on the ground, one after the other
  const back = seen.slice(1, -1).reduceRight((under, c) => over(c, under), eight(ground.rgb))
  return { names, needs, front: over(seen[0], back), back }
}

/** One pair, checked: a line for the table. */
function check(text, colours) {
  const { names, needs, front, back } = pairOf(text, colours)
  const atLeast = NEEDS[needs] ?? +needs
  const is = contrast(front, back)
  const row = { pair: Object.keys(colours ?? {}).length ? names.join(" on ") : "", colours: `${hex(front)} on ${hex(back)}`, is: (Math.floor(is * 100) / 100).toFixed(2), needs: `needs ${atLeast}`, ok: is >= atLeast, advice: "" }
  if (row.ok) return row
  // what to change: the one that needs the smaller step. The snow is white, so there it is the ground
  const behind = nearest(back, front, atLeast), inFront = needs === "snow" ? null : nearest(front, back, atLeast)
  const [better, name] = !inFront || (behind && behind.d < inFront.d) ? [behind, names[1]] : [inFront, names[0]]
  if (better) row.advice = `${colours ? name : hex(better === behind ? back : front)} could be ${hex(better.rgb)}`
  return row
}

function table(rows) {
  const wide = (key) => Math.max(...rows.map((r) => r[key].length))
  for (const r of rows) {
    const cells = [r.pair.padEnd(wide("pair")), r.colours, r.is.padStart(wide("is")), r.needs.padEnd(wide("needs")), r.ok ? "ok" : "TOO LOW", r.advice]
    console.log(`  ${cells.filter(Boolean).join("   ")}`)
  }
}

/** The same colour in every notation, after what was asked. */
function spell(text, _, all) {
  const colour = read(text)
  if (!colour) throw new Unclear(`"${text}" is neither a pair ("ink on ground"), nor a file, nor a colour that can be read here.`)
  const rgb = eight(colour.rgb), [h, s, l] = toHsl(rgb), [L, C, H] = toOklch(rgb)
  const hue = C < 0.0005 ? 0 : H
  const alpha = colour.a < 1 ? ` / ${+colour.a.toFixed(3)}` : ""
  const cut = (v, n) => String(+v.toFixed(n))
  const channels = rgb.map((v) => Math.round(v * 255)).join(" ")
  const hsl = `${cut(h, 1)} ${cut(s * 100, 1)}% ${cut(l * 100, 1)}%`
  const spellings = [hex(rgb) + (alpha && Math.round(colour.a * 255).toString(16).padStart(2, "0")), `rgb(${channels}${alpha})`, `hsl(${hsl}${alpha})`, `oklch(${cut(L, 3)} ${cut(C, 3)} ${cut(hue, 1)}${alpha})`]
  const asked = all.length > 1 ? [text.trim().padEnd(Math.max(...all.map((t) => t.trim().length)))] : []
  console.log(`  ${[...asked, ...spellings].join("   ")}`)
}

// ---------------------------------------------------------------- what was asked

function checkFile(name) {
  let file
  try {
    file = JSON.parse(readFileSync(name, "utf8"))
  } catch (e) {
    throw new Unclear(e instanceof SyntaxError ? `${name} is not good JSON: ${e.message}` : `${name} cannot be opened: ${e.message}`)
  }
  const { pairs, ...themes } = file
  if (!Array.isArray(pairs) || !pairs.length) throw new Unclear(`${name} has no "pairs": a list such as ["ink on ground", "ink on card"].`)
  if (!Object.keys(themes).length) throw new Unclear(`${name} has no colours: "day": { "ground": "#e6eff6", "ink": "#10202e" }.`)
  return Object.entries(themes).flatMap(([theme, colours]) => {
    if (!colours || typeof colours !== "object") throw new Unclear(`"${theme}" in ${name} is not a list of colours: { "ground": "#e6eff6", "ink": "#10202e" }.`)
    const rows = pairs.map((pair) => {
      try {
        return check(pair, colours)
      } catch (e) {
        if (e instanceof Unclear) e.message = `${theme}, "${pair}": ${e.message}`
        throw e
      }
    })
    console.log(`\n${theme}`)
    table(rows)
    return rows
  })
}

const asked = process.argv.slice(2)
if (!asked.length || asked.some((a) => ["--help", "-h", "help"].includes(a))) {
  console.log(HELP)
  process.exit(asked.length ? 0 : 2)
}
try {
  const isPair = (a) => /\S\s+on\s+\S/.test(a), isFile = (a) => !isPair(a) && /\.json$/i.test(a)
  asked.filter((a) => !isPair(a) && !isFile(a)).forEach(spell)
  const rows = asked.filter(isFile).flatMap(checkFile)
  const loose = asked.filter(isPair).map((a) => check(a))
  if (loose.length) {
    console.log("")
    table(loose)
    rows.push(...loose)
  }
  const low = rows.filter((r) => !r.ok).length
  if (rows.length) console.log(low ? `\n${low} of ${rows.length} pairs ${low > 1 ? "do" : "does"} not stand out enough.` : `\nAll ${rows.length} pairs will do.`)
  process.exitCode = low ? 1 : 0
} catch (e) {
  if (!(e instanceof Unclear)) throw e
  console.error(e.message)
  process.exitCode = 2
}
