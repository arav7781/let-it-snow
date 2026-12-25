// The types of snow.js (let-it-snow 1.0.0). What each thing does is told in full there.

/** What letItSnow can be told. All of it may be left out. */
export interface SnowOptions {
  /**
   * What it lies on: a selector, "[data-snow]" unless you say otherwise. The value of an element's own data-snow can be a
   * depth in pixels ("18"; "0" is none), or "letters" to lie on the letters of a heading, or both ("letters 12").
   */
  on?: string
  /**
   * The switches that stop it and start it again, buttons or checkboxes: a selector, "[data-snow-switch]". What they say
   * is kept right (aria-pressed, or aria-checked with role="switch"). One that has data-snow-switch="own" is left to the app.
   */
  switches?: string
  /** How deep it lies, in pixels, unless the element says so itself. 13. */
  deep?: number
  /** How much falls: 1 is calm, 2 is a lot. */
  amount?: number
  /** The bank along the foot of the window, which rises as the page is read. true. */
  bank?: boolean
  /** Does the pointer brush it off? true. */
  brush?: boolean
  /** The key in localStorage under which the choice of the visitor is remembered: "snow". null: it is not remembered. */
  remember?: string | null
}

/** What letItSnow gives back. */
export interface Snowing {
  /** Is it snowing now? */
  readonly snowing: boolean
  /** Stop it, or let it snow again. That is remembered. */
  set(on: boolean): void
  toggle(): void
  /** Be told whenever it is stopped or started. Returns the way to stop being told. */
  subscribe(tell: (snowing: boolean) => void): () => void
  /** The colours have changed in a way that it cannot see by itself: read them again. */
  look(): void
  /** Take everything away again, and leave the page as it was. */
  stop(): void
}

/** The whole of it, for most pages. Calling it again replaces the one before. */
export function letItSnow(options?: SnowOptions): Snowing

/** Is it snowing? The visitor decides, and that is remembered. */
export const weather: {
  snowing(): boolean
  set(on: boolean): void
  subscribe(tell: (snowing: boolean) => void): () => void
}

/** Let it fall on a canvas of your own: class "snow-sky", aria-hidden, the first thing in <body>. */
export function fallOn(canvas: HTMLCanvasElement, options?: Pick<SnowOptions, "amount" | "bank" | "brush">): { stop(): void }

export interface LyingOptions {
  /** How deep it gets, in pixels. On a box 13; on letters about a sixth of their size. */
  deep?: number | undefined
  /** Another number gives other mounds. */
  seed?: number
  /** What it lies on, if that is not the parent of the canvas. */
  on?: Element
}

/** Let it lie on a box, with a canvas of your own in it: class "snow-cap", aria-hidden. */
export function lieOn(canvas: HTMLCanvasElement, options?: LyingOptions): { stop(): void }

/** Let it lie on the letters of a heading, with a canvas of your own in it: class "snow-cap", aria-hidden. */
export function lieOnLetters(canvas: HTMLCanvasElement, options?: LyingOptions): { stop(): void }

/** Is it that time of the year? "month-day", the first day and the last: from "12-01" to "01-06" unless you say otherwise. */
export function inSeason(date?: Date, season?: { from?: string; to?: string }): boolean

/** Something that is wrong with the way it is set up, and what to do about it. */
export interface Finding {
  level: "error" | "warn"
  what: string
  fix: string
  element?: Element
}

/** Is it set up right? For whoever puts it on a site: run it in the page. One that is in order gives an empty list. */
export function check(): Finding[]
