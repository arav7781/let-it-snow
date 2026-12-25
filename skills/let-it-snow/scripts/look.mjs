#!/usr/bin/env node
// Look at a page the way its visitors will, and ask the snow's own check() what is wrong. `--help` says how to ask.
// Node 18 or newer, and a Chrome, Edge, Brave or Chromium that is there already. Nothing to install.
import { spawn } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { homedir, tmpdir } from "node:os"
import { delimiter, join, resolve } from "node:path"

const HELP = `Look at a page with snow on it: by day, by night, on a tablet, on a phone, down to its end, with less motion, and
switched off.
It takes the pictures, runs check() in each of them, and says what the browser's console complained about.

  node look.mjs http://localhost:3000
  node look.mjs http://localhost:3000 http://localhost:3000/pricing --out /tmp/after

  --out <folder>     where the pictures go. If you say nothing, a folder in the system's temporary one
  --night "<js>"     how this app is made dark, as JavaScript to run in the page. It is only needed if the app neither
                     follows the system nor goes by "dark" in class, data-theme, data-mode or data-bs-theme on <html>:
                     --night "localStorage.theme = 'noir'; location.reload()"
  --first "<js>"     something to do on every page before it is looked at, such as opening the menu on a phone:
                     --first "document.querySelector('.menu-button')?.click()"
  --wait <ms>        how long to wait before the first picture of a page, 2500. More if it loads its content late
  --browser <path>   the browser to use, if it is not found by itself

The browser is opened without a window and with an empty profile of its own, so every look is a first visit, and nobody is
signed in. It ends with 1 if something is wrong with the snow. A page without snow only has its picture taken, so run it
once before you start: then you know what the page looked like, and which complaints of the console were there already.`

// ---------------------------------------------------------------- what was asked

const urls = [], options = {}
for (let args = process.argv.slice(2); args.length; ) {
  const word = args.shift()
  if (word === "--help" || word === "-h") options.help = true
  else if (word.startsWith("--")) options[word.slice(2)] = args.shift()
  else urls.push(/^\w+:\/\//.test(word) ? word : `http://${word}`)
}
const unknown = Object.keys(options).filter((o) => !["help", "out", "night", "first", "wait", "browser"].includes(o))
if (options.help || !urls.length || unknown.length) {
  if (unknown.length) console.error(`There is no --${unknown[0]}.\n`)
  console.log(HELP)
  process.exit(options.help ? 0 : 2)
}
const folder = resolve(options.out ?? join(tmpdir(), "let-it-snow"))
const patience = +(options.wait ?? 2500)

// ---------------------------------------------------------------- the browser, spoken to through a pipe

function findBrowser() {
  const { env, platform } = process
  if (options.browser ?? env.CHROME_PATH) return options.browser ?? env.CHROME_PATH
  const mac = ["Google Chrome", "Microsoft Edge", "Brave Browser", "Chromium"].map((n) => `Applications/${n}.app/Contents/MacOS/${n}`)
  const windows = ["Google/Chrome/Application/chrome.exe", "Microsoft/Edge/Application/msedge.exe", "BraveSoftware/Brave-Browser/Application/brave.exe"]
  const linux = ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "microsoft-edge", "brave-browser"]
  const places =
    platform === "darwin" ? ["/", homedir()].flatMap((d) => mac.map((p) => join(d, p)))
    : platform === "win32" ? [env.PROGRAMFILES, env["PROGRAMFILES(X86)"], env.LOCALAPPDATA].filter(Boolean).flatMap((d) => windows.map((p) => join(d, p)))
    : (env.PATH ?? "").split(delimiter).flatMap((d) => linux.map((p) => join(d, p)))
  return places.find((p) => existsSync(p))
}
const program = findBrowser()
if (!program || !existsSync(program)) {
  console.error(program ? `There is no browser at ${program}.` : "No Chrome, Edge, Brave or Chromium was found. Say where it is with --browser <path>, or look at the page with a browser tool of your own.")
  process.exit(2)
}
const profile = mkdtempSync(join(tmpdir(), "let-it-snow-profile-"))
const browser = spawn(program, [
  "--headless=new", "--remote-debugging-pipe", `--user-data-dir=${profile}`, "--no-first-run", "--no-default-browser-check", "--hide-scrollbars",
  "--mute-audio", "--use-mock-keychain", "--password-store=basic", "--disable-background-networking", "--disable-component-update", "--disable-sync",
  ...(process.getuid?.() === 0 ? ["--no-sandbox"] : []), "about:blank",
], { stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"] })

/** Everything is put away, however it ends. */
function leave(code, sorry) {
  if (sorry) console.error(sorry)
  browser.removeAllListeners("exit")
  browser.on("exit", () => {
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
    process.exit(code)
  })
  browser.kill("SIGKILL")
}
browser.on("exit", () => leave(2, "The browser closed by itself before it was done."))
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => leave(2, "Stopped."))
setTimeout(() => leave(2, "This took too long. Is the page still loading something?"), 60000 + urls.length * 60000).unref()

let count = 0, session, unfinished = []
const waiting = new Map(), listeners = new Set()
const heard = (message) => {
  const { id, result, error } = message
  if (id) (error ? waiting.get(id).no(new Error(error.message)) : waiting.get(id).ok(result), waiting.delete(id))
  else listeners.forEach((tell) => tell(message))
}
browser.stdio[4].setEncoding("utf8").on("data", (chunk) => {
  // each message ends with a zero
  for (let at; (at = chunk.indexOf("\0")) >= 0; chunk = chunk.slice(at + 1)) {
    heard(JSON.parse(unfinished.join("") + chunk.slice(0, at)))
    unfinished = []
  }
  unfinished.push(chunk)
})
const send = (method, params = {}) =>
  new Promise((ok, no) => {
    waiting.set(++count, { ok, no })
    browser.stdio[3].write(JSON.stringify({ id: count, method, params, sessionId: session }) + "\0")
  })
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms))
/** Run a function in the page. It is sent as text, so it can use nothing from here but what it is given. */
async function inPage(fn, ...given) {
  const { result, exceptionDetails: wrong } = await send("Runtime.evaluate", { expression: typeof fn === "string" ? fn : `(${fn})(...${JSON.stringify(given)})`, awaitPromise: true, returnByValue: true })
  if (wrong) throw new Error(wrong.exception?.description ?? wrong.text)
  return result.value
}

// ---------------------------------------------------------------- what is asked of the page (these run in it)

/** Its ground and its ink: they are other ones by night. */
const colours = () => [document.documentElement, document.body].map((el) => getComputedStyle(el).backgroundColor + getComputedStyle(el).color).join()

const setDark = (name) => {
  const root = document.documentElement
  if (name === "class") root.classList.add("dark")
  else root.setAttribute(name, "dark")
}

/** Is it dressed for winter, but winter is switched off? The stylesheets hang on the season, and <html> does not say it. */
const asleep = () => {
  const names = (s) => {
    try {
      return [...s.cssRules].some((r) => r.cssText.includes("[data-season="))
    } catch {
      return false // a stylesheet from another site may not be read
    }
  }
  return !document.documentElement.dataset.season && !document.querySelector(".snow-sky") && [...document.styleSheets].some(names)
}

const findings = () => {
  const sky = document.querySelector(".snow-sky")
  if (sky?.check) return sky.check().map(({ level, what, fix }) => ({ level, what, fix }))
  return document.querySelector("[data-snow], [data-snow-switch], .snow-cap") ? [{ level: "error", what: "Nothing falls, although this page is meant to have snow.", fix: "Is letItSnow() called, or <Snow /> put in? Is it the season? See what the console says." }] : null
}

/** Scroll what this page scrolls: the window, or in many apps an element in it. Told nothing, it says where there is snow to look at. */
const scroll = (to) => {
  const tall = (el) => el.scrollHeight > el.clientHeight + 40
  const inner = [...document.querySelectorAll("body *")].filter((el) => el.clientHeight > innerHeight * 0.6 && tall(el) && /auto|scroll/.test(getComputedStyle(el).overflowY))
  const page = document.scrollingElement
  const it = tall(page) || !inner.length ? page : inner.sort((a, b) => b.scrollHeight - a.scrollHeight)[0]
  if (to !== undefined) return it.scrollTo({ top: to, behavior: "instant" })
  const end = it.scrollHeight - it.clientHeight
  const tops = [...document.querySelectorAll(".snow-cap")].filter((c) => c.offsetWidth).map((c) => c.getBoundingClientRect().top + it.scrollTop).sort((a, b) => a - b)
  const stops = [0]
  for (const top of tops) if (top > stops.at(-1) + innerHeight * 0.75) stops.push(Math.min(end, Math.round(top - innerHeight * 0.25)))
  return { end, stops: [...new Set(stops)] }
}

const canvases = () => [...document.querySelectorAll(".snow-sky, .snow-cap")].map((c) => (c.width && c.height ? c.toDataURL().length + c.toDataURL().slice(-400) : ""))

/** The switches that somebody can see, or would if they scrolled down to them. */
const switchInSight = () =>
  [...document.querySelectorAll("[data-snow-switch]")].find((el) => {
    const { left, right, width } = el.getBoundingClientRect()
    return width && right > 0 && left < innerWidth && getComputedStyle(el).visibility === "visible"
  })

const pressSwitch = async (inSight) => {
  const snowing = () => document.documentElement.hasAttribute("data-snowing")
  const button = inSight ?? document.querySelector("[data-snow-switch]")
  if (!button) return "there is none, so nobody can stop the snow"
  const before = snowing()
  button.click()
  await new Promise((ok) => setTimeout(ok, 100))
  return before && !snowing() ? "" : "it was pressed, and the snow did not stop"
}

// ---------------------------------------------------------------- looking

const pictures = [], found = new Map(), complaints = new Map(), notes = new Set()
const note = (all, key, where) => all.set(key, (all.get(key) ?? new Set()).add(where))
let wrong = false, look = ""

async function open(url, { size: [width, height], phone = false, dark = false, still = false }) {
  await send("Storage.clearDataForOrigin", { origin: new URL(url).origin, storageTypes: "all" }).catch(() => {})
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: phone ? 2 : 1, mobile: phone })
  await send("Emulation.setTouchEmulationEnabled", { enabled: phone })
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: dark ? "dark" : "light" }, { name: "prefers-reduced-motion", value: still ? "reduce" : "no-preference" }] })
  const loaded = new Promise((ok) => {
    const tell = ({ method }) => method === "Page.loadEventFired" && (listeners.delete(tell), ok())
    listeners.add(tell)
    setTimeout(ok, 20000)
  })
  const { errorText } = await send("Page.navigate", { url })
  if (errorText) throw new Error(`${url} does not open (${errorText}). Is the app running?`)
  await loaded
  await sleep(patience)
  if (options.first) await inPage(options.first).then(() => sleep(900))
}

async function picture(name) {
  const { data } = await send("Page.captureScreenshot", { format: "png" })
  writeFileSync(join(folder, `${name}.png`), Buffer.from(data, "base64"))
  pictures.push(`${name}.png`)
}

/** Every stretch of the page that has snow lying in it, and the end of it. */
async function wholePage(name, most) {
  const { end, stops } = await inPage(scroll)
  for (const [i, top] of stops.slice(0, most).entries()) {
    if (top) await inPage(scroll, top).then(() => sleep(900))
    await picture(stops.length > 1 ? `${name}-${i + 1}` : name)
  }
  if (end > 40 && !stops.slice(0, most).includes(end)) {
    await inPage(scroll, 1e9).then(() => sleep(1400)) // the bank at the foot of the window has to rise
    await picture(`${name}-end`)
  }
  await inPage(scroll, 0)
}

async function makeDark(day) {
  const other = async () => (await inPage(colours)) !== day
  if (options.night) {
    await inPage(options.night)
    await sleep(patience)
    return (await other()) ? "with --night" : ""
  }
  if (await other()) return "follows the system's setting"
  for (const name of ["class", "data-theme", "data-mode", "data-bs-theme"]) {
    const was = await inPage((n) => document.documentElement.getAttribute(n), name)
    await inPage(setDark, name)
    await sleep(700)
    if (await other()) return `${name}="dark" on <html>`
    await inPage((n, v) => (v === null ? document.documentElement.removeAttribute(n) : document.documentElement.setAttribute(n, v)), name, was)
  }
  return ""
}

async function lookAt(url, prefix) {
  const desk = { size: [1440, 900] }, phone = { size: [390, 844], phone: true }
  const ask = async (name) => {
    look = prefix + name
    const all = (await inPage(asleep)) ? null : await inPage(findings)
    all?.forEach((f) => note(found, JSON.stringify(f), look))
    return all
  }

  look = `${prefix}day`
  await open(url, desk)
  const day = await inPage(colours)
  const snows = await ask("day")
  await wholePage(`${prefix}day`, 4)
  if (snows) {
    const sorry = await inPage(`(${pressSwitch})((${switchInSight})())`)
    if (sorry) wrong = true
    notes.add(`The switch: ${sorry || "it stops the snow."}`)
    if (!sorry) await sleep(2500).then(() => picture(`${prefix}off`))
  } else notes.add((await inPage(asleep)) ? `There is no snow on ${url}: the season is off, <html> has no data-season="winter".` : `There is no snow on ${url}. Before you start, that is as it should be.`)

  look = `${prefix}night`
  await open(url, { ...desk, dark: true })
  const how = await makeDark(day)
  if (how) {
    await ask("night")
    await wholePage(`${prefix}night`, 4)
  }
  notes.add(how ? `By night: ${how}.` : "By night: it looks the same as by day. If this app does have a dark mode, say how it is switched on, with --night.")

  // between the two: a row of three may break here, a menu may fold
  look = `${prefix}tablet`
  await open(url, { size: [820, 1180] })
  await ask("tablet")
  await wholePage(`${prefix}tablet`, 2)

  look = `${prefix}phone`
  await open(url, phone)
  if ((await ask("phone")) && !(await inPage(`!!(${switchInSight})()`))) notes.add("On the phone the switch is out of sight. That is right if it is in a menu that folds away, and wrong if it is nowhere.")
  await wholePage(`${prefix}phone`, 3)
  if (how) {
    look = `${prefix}phone-night`
    await open(url, { ...phone, dark: true })
    await makeDark(day)
    await ask("phone-night")
    await picture(`${prefix}phone-night`)
  }

  if (!snows) return
  look = `${prefix}still`
  await open(url, { ...desk, still: true })
  await picture(`${prefix}still`)
  const before = await inPage(canvases)
  await sleep(1000)
  const same = JSON.stringify(before) === JSON.stringify(await inPage(canvases))
  if (!same) wrong = true
  notes.add(`Less motion: ${same ? "the snow stands still for whoever asks for that." : "the snow moves, although less motion was asked for."}`)
}

try {
  mkdirSync(folder, { recursive: true })
  const { targetInfos } = await send("Target.getTargets")
  session = (await send("Target.attachToTarget", { targetId: targetInfos.find((t) => t.type === "page").targetId, flatten: true })).sessionId
  listeners.add(({ method, params }) => {
    const says =
      method === "Runtime.exceptionThrown" ? params.exceptionDetails.exception?.description ?? params.exceptionDetails.text
      : method === "Runtime.consoleAPICalled" && params.type === "error" ? params.args.map((a) => a.value ?? a.description ?? "").join(" ")
      : method === "Log.entryAdded" && params.entry.level === "error" ? `${params.entry.text} ${params.entry.url ?? ""}`
      : ""
    if (says && !says.includes("favicon.ico")) note(complaints, says.replace(/\s+/g, " ").slice(0, 600), look)
  })
  for (const domain of ["Page", "Runtime", "Log"]) await send(`${domain}.enable`)
  const nameOf = (url) => (new URL(url).pathname + new URL(url).search).replace(/\W+/g, "-").replace(/^-|-$/g, "") || "home"
  for (const url of urls) await lookAt(url, urls.length > 1 ? `${nameOf(url)}-` : "")

  console.log(`Pictures, in ${folder}:\n  ${pictures.join("  ")}`)
  const all = [...found].map(([f, where]) => ({ ...JSON.parse(f), where: [...where].join(", ") })).sort((a, b) => a.level.localeCompare(b.level))
  if (all.length) {
    console.log("\nWhat check() found:")
    for (const { level, what, fix, where } of all) console.log(`  ${level === "error" ? "ERROR" : "warn "}  ${what}\n         ${fix}\n         (${where})`)
    wrong ||= all.some((f) => f.level === "error")
  } else if (![...notes].some((n) => n.startsWith("There is no snow"))) console.log("\ncheck() found nothing wrong.")
  if (complaints.size) console.log(`\nWhat the console complained about (was it so before the snow?):\n${[...complaints].map(([says, where]) => `  ${says}\n         (${[...where].join(", ")})`).join("\n")}`)
  console.log(`\n${[...notes].join("\n")}\n\nNow look at the pictures: check() sees what is wrong, not what is ugly.`)
  leave(wrong ? 1 : 0)
} catch (e) {
  leave(2, e.message)
}
