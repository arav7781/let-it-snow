"use client"

// let-it-snow for React and Next. Keep this file in a folder of its own beside snow.js, the way it comes: next to it,
// "./snow.js" would mean this very file to TypeScript. And import snow.css once, where the app imports its global styles.
//
//   <body>
//     <Snow />                                               it falls, behind everything: first in <body>
//     <nav> ... <SnowToggle className="..." /></nav>         the visitor can stop it
//     <h1>Good evening <SnowOnLetters /></h1>                it lies on the letters
//     <article className="card"> ... <SnowCap /></article>   it lies on a box

import { useEffect, useRef, useSyncExternalStore, type ComponentPropsWithoutRef } from "react"
import { fallOn, inSeason, lieOn, lieOnLetters, weather } from "../snow.js"

/**
 * The season, in one place: with "off" here all of it is gone. "by date" is from 1 December to 6 January, by the clock of
 * the visitor. (If a server component needs to know too, for a class on <html>, move this to a file without "use client".)
 */
const SEASON = "on" as "on" | "off" | "by date"

const never = () => () => {}
/** A page that was built in November cannot know the date, so by date the server draws nothing and the browser decides. */
const useSeason = () => useSyncExternalStore(never, () => SEASON === "on" || (SEASON === "by date" && inSeason()), () => SEASON === "on")

type Falling = { amount?: number; bank?: boolean; brush?: boolean }
type Lying = { deep?: number; seed?: number }

/** What falls. Once on the page, first in <body>. `amount`: 1 is calm, 2 is a lot. */
export function Snow(props: Falling) {
  return useSeason() ? <Sky {...props} /> : null
}

function Sky({ amount = 1, bank = true, brush = true }: Falling) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => (ref.current ? fallOn(ref.current, { amount, bank, brush }).stop : undefined), [amount, bank, brush])
  return <canvas ref={ref} className="snow-sky" aria-hidden />
}

/**
 * Snow along the top of the box that this is put in, which must not cut off what hangs over its edge (no overflow-hidden).
 * `deep` is about how deep it gets, in pixels. Give each its own `seed`, or they all have the same mounds.
 */
export function SnowCap(props: Lying) {
  return useSeason() ? <Cap {...props} /> : null
}

function Cap({ deep = 13, seed = 1 }: Lying) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => (ref.current ? lieOn(ref.current, { deep, seed }).stop : undefined), [deep, seed])
  return <canvas ref={ref} className="snow-cap" aria-hidden />
}

/** Snow on the letters of the heading that this is put in, however it wraps. */
export function SnowOnLetters(props: Lying) {
  return useSeason() ? <Letters {...props} /> : null
}

function Letters({ deep, seed = 1 }: Lying) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => (ref.current ? lieOnLetters(ref.current, { deep, seed }).stop : undefined), [deep, seed])
  return <canvas ref={ref} className="snow-cap" aria-hidden />
}

/** The switch: it stops the snow, for anyone who would rather read without it, and starts it again. Style it like the other buttons of the app. */
export function SnowToggle({ children, onClick, ...rest }: ComponentPropsWithoutRef<"button">) {
  // the server cannot know what the visitor chose last time, so it says that it is snowing
  const snowing = useSyncExternalStore(weather.subscribe, weather.snowing, () => true)
  if (!useSeason()) return null
  return (
    <button
      type="button"
      aria-label="Snow"
      title={snowing ? "Stop the snow" : "Let it snow"}
      {...rest}
      aria-pressed={snowing}
      data-snow-switch="own"
      onClick={(e) => {
        onClick?.(e)
        weather.set(!snowing)
      }}
    >
      {children ?? <Flake />}
    </button>
  )
}

function Flake() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 2v20M3.3 7l17.4 10M20.7 7 3.3 17M9 4l3 3 3-3M9 20l3-3 3 3M3.6 11.2 7.7 10 6.6 5.9M20.4 12.8 16.3 14l1.1 4.1M20.4 11.2 16.3 10l1.1-4.1M3.6 12.8 7.7 14l-1.1 4.1" />
    </svg>
  )
}
