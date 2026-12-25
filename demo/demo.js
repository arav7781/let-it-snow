// The demo. The snow itself is one import and one call, as it would be on any page; the rest of this file is the page.
import { letItSnow } from "../skills/let-it-snow/assets/snow.js"

const root = document.documentElement
const $ = (css) => document.querySelector(css)
const $$ = (css) => [...document.querySelectorAll(css)]

// ---------- the snow ----------

// The five bars, from a dusting to snowed in. The second is what the engine does when it is told nothing.
const LEVELS = [
  { amount: 0.5, deep: 6 },
  { amount: 1, deep: 13 },
  { amount: 1.8, deep: 18 },
  { amount: 2.6, deep: 22 },
  { amount: 3.6, deep: 26 },
]
const own = $$('[data-snow]:not([data-snow=""])').map((el) => [el, el.dataset.snow]) // what says itself how deep it lies on it
let snow

function letIt(level) {
  const { amount, deep } = LEVELS[level]
  // `deep` is for whatever does not say so itself. Here the bars go for the others too, so those are told each time.
  // (On letters it lies a sixth as deep as they are large; much more would be too heavy for them.)
  for (const [el, said] of own) {
    const more = deep / 13
    if (said === "letters") el.dataset.snow = `letters ${Math.round(parseFloat(getComputedStyle(el).fontSize) * 0.16 * (0.7 + 0.3 * more))}`
    else el.dataset.snow = Math.round(said * (0.35 + 0.65 * more))
  }
  snow = letItSnow({ amount, deep }) // calling it again replaces the one before
  $(".code code").textContent = `letItSnow({ amount: ${amount}, deep: ${deep} })`
}

const level = () => +$(".levels input:checked").value
$(".levels").addEventListener("change", () => {
  letIt(level())
  snow.set(true) // whoever says how much would like to see it
})
letIt(level())
root.classList.add("running")

// the letters have another size in another window
let width = innerWidth, later
addEventListener("resize", () => {
  clearTimeout(later)
  if (innerWidth !== width) later = setTimeout(() => letIt(level()), 250)
  width = innerWidth
})

// ---------- night ----------

const night = $(".night")
night.setAttribute("aria-pressed", root.classList.contains("dark"))
night.addEventListener("click", () => {
  const dark = root.classList.toggle("dark")
  night.setAttribute("aria-pressed", dark)
  localStorage.setItem("theme", dark ? "dark" : "light")
  // night falls slowly, and the snow's colours with it (demo.css): the engine is told to look at them again on the way
  const end = performance.now() + 900
  const fall = () => {
    snow.look()
    if (performance.now() < end) requestAnimationFrame(fall)
  }
  fall()
})

$(".code button").hidden = !navigator.clipboard // (it is there only on https and on localhost)
$(".code button").addEventListener("click", async ({ target }) => {
  await navigator.clipboard.writeText($(".code code").textContent)
  target.textContent = "Copied"
  setTimeout(() => (target.textContent = "Copy"), 1600)
})

// ---------- the post room ----------

const sent = [18, 24, 12, 31, 42, 36, 27] // today is the last
const chart = $("#chart")

// (no snow on these: their height is the data)
function plot() {
  const most = Math.max(...sent)
  sent.forEach((n, i) => {
    const day = new Date()
    day.setDate(day.getDate() - (sent.length - 1 - i))
    const today = i === sent.length - 1
    const li = chart.children[i] ?? chart.appendChild(Object.assign(document.createElement("li"), { innerHTML: "<b></b><i></i><span></span>" }))
    li.classList.toggle("today", today)
    li.querySelector("b").textContent = n
    li.style.setProperty("--n", n / most)
    li.querySelector("span").textContent = today ? "Today" : day.toLocaleDateString("en", { weekday: "short" })
  })
  $("#total").textContent = sent.reduce((a, b) => a + b)
}
plot()

const form = $("#send")
const colours = ["brass", "blue", "berry", "evergreen"]
let printed = 0
form.addEventListener("input", () => ($("#kg").textContent = `${(+form.kg.value).toFixed(1)} kg`))
form.addEventListener("submit", (e) => {
  e.preventDefault()
  const parcels = $("#parcels")
  const li = document.createElement("li")
  li.className = `${colours[printed++ % 4]} ${form.ribbon.checked ? "ribbon" : ""}`
  // This is all it takes: whatever comes later and has data-snow gets its snow too.
  li.dataset.snow = ""
  for (const [tag, text] of [["strong", form.to.value], ["span", `${form.town.value}, ${(+form.kg.value).toFixed(1)} kg`], ["span", "Label printed just now"]])
    li.appendChild(document.createElement(tag)).textContent = text
  parcels.prepend(li)
  if (parcels.children.length > 8) parcels.lastElementChild.remove()
  sent[sent.length - 1]++
  plot()
  $("#said").textContent = `A label for ${form.to.value}. ${sent.at(-1)} parcels today.`
  $("#way").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "nearest" })
})
