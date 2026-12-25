# Where it goes in, framework by framework

Four things have to be put somewhere, whatever the app is made with:

1. `data-season="winter"` on `<html>`, in one place.
2. `snow.css` and then `winter.css`, after the app's own global styles.
3. The sky: `letItSnow()`, or `<Snow />` in React.
4. The marks on what it lies on, and the switch (steps 5 and 6 of `SKILL.md`).

**Tried**: plain HTML; React 19 with Next 15, both routers, in development and built; React 19 in the browser alone. **Written, but
not tried**: all the others. They follow from how those frameworks work and from what the engine needs, so look twice there, and
trust `look.mjs` more than this file.

- [Next, App Router](#next-app-router) · [Next, Pages Router](#next-pages-router) · [React in the browser alone: Vite and others](#react-in-the-browser-alone-vite-and-others) · [React Router 7, Remix](#react-router-7-remix)
- [Pages from templates on a server, static sites](#pages-from-templates-on-a-server-static-sites) · [WordPress](#wordpress)
- [Vue, Nuxt](#vue-nuxt) · [Svelte](#svelte) · [Astro](#astro) · [Angular](#angular)
- [A season that comes and goes by date](#a-season-that-comes-and-goes-by-date)
- [React without TypeScript, or older than 18](#react-without-typescript-or-older-than-18) · [Web components](#web-components)

## Next, App Router

As in step 3 of `SKILL.md`. `season.ts` has no `"use client"` in it, on purpose: what a server component imports from a client file
is a reference and not the value, so `SEASON === "on"` would be false there.

`<SnowCap />`, `<SnowOnLetters />` and `<SnowToggle />` can be put into server components as they are.

If the root layout has several `<html>` (route groups with a layout each), the attribute and `<Snow />` go into each of them;
all of them read the same `SEASON`.

## Next, Pages Router

```tsx
// pages/_document.tsx
import { SEASON } from "../components/snow/season"
<Html lang="en" data-season={SEASON === "on" ? "winter" : undefined}>
```

```tsx
// pages/_app.tsx: the only place where Next lets global styles in
import "../styles/globals.css"
import "../components/snow/snow.css"
import "../components/snow/winter.css"
import { Snow } from "../components/snow/react/snow"

export default function App({ Component, pageProps }) {
  return (
    <>
      <Snow />
      <Component {...pageProps} />
    </>
  )
}
```

The sky is inside `<div id="__next">` then. That is fine as long as that element has no background, transform or filter.

## React in the browser alone: Vite and others

There is no server, so `index.html` can decide, and the page is winter before the first script has run:

```html
<html lang="en" data-season="winter">
```

```ts
// src/snow/season.ts: index.html decides, this only passes it on
export const SEASON: "on" | "off" | "by date" = document.documentElement.dataset.season === "winter" ? "on" : "off"
```

Import the two stylesheets in `src/main.tsx` after the app's own, and make `<Snow />` the first thing that `<App />` returns. It is
inside `<div id="root">` then, so `#root` and the wrappers in it are the ones that must not paint a ground.

## React Router 7, Remix

`app/root.tsx` writes the document: `data-season` on its `<html>`, `<Snow />` first in its `<body>`, the stylesheets imported there after
the app's own. `season.ts` as in Next.

## Pages from templates on a server, static sites

Rails, Django, Laravel, PHP, Hugo, Jekyll, Eleventy and their like: as for plain HTML, in the one layout that has `<html>`.

- Put the folder where files are served under their own names (`public/`, `static/`). A pipeline that adds a fingerprint to file names
  breaks the `import("./snow.js")` in `start.js`, because nobody rewrites that name.
- Write the paths from the root (`/snow/snow.css`), or they break on `/blog/first-post`.
- No shared layout, but a folder of separate pages? Then the attribute would be in all of them. Use `season.js` from "by date", below:
  one file decides, and every page only loads it.
- Pages that swap their `<body>` instead of loading (Turbo, htmx) keep their snow: `letItSnow` notices a new body.

## WordPress

In a child theme, so that an update does not wipe it out. The folder goes into the theme.

```php
// functions.php. The season: take the first line out in January
add_filter( 'language_attributes', fn( $html ) => $html . ' data-season="winter"' );

add_action( 'wp_enqueue_scripts', function () {
  $snow = get_stylesheet_directory_uri() . '/snow';
  wp_enqueue_style( 'snow', "$snow/snow.css", [], '1.0.0' );
  wp_enqueue_style( 'winter', "$snow/winter.css", [ 'snow' ], '1.0.0' );
  wp_enqueue_script_module( 'snow', "$snow/start.js", [], '1.0.0' ); // WordPress 6.5 and later
}, 100 );
```

Marks go into the theme's templates or, in the block editor, with a selector of your own: `letItSnow({ on: ".wp-block-column, h1" })` in
`start.js`. An element says "letters" in its own `data-snow`, so a heading needs the attribute.

## Vue, Nuxt

Use `start.js` from step 3, and start it once Vue has taken over the page, not before:

```js
onMounted(() => import("./snow/start.js")) // in App.vue
```

The attribute is in `index.html`. In Nuxt it is in `nuxt.config`, `app: { head: { htmlAttrs: { "data-season": "winter" } } }`, the stylesheets are in
its `css: []`, and the start is a plugin that only runs in the browser:

```ts
// plugins/snow.client.ts
export default defineNuxtPlugin((nuxt) => nuxt.hook("app:mounted", () => { import("~/snow/start.js") }))
```

The marks are attributes in the templates. The canvases that the engine adds are not Vue's, and Vue leaves them alone.

## Svelte

The attribute is on `<html>` in `src/app.html` (SvelteKit) or `index.html`. In the root layout: import the two stylesheets, and

```js
onMount(() => { import("../snow/start.js") })
```

## Astro

In the layout: the attribute on `<html>`, the stylesheets imported in the front matter, and before `</body>`

```html
<script>import "../snow/start.js"</script>
```

Astro bundles it. Inside a React island use the components, for the same reason as in Next.

## Angular

The attribute is in `src/index.html`; the stylesheets go into `styles` in `angular.json`, after the app's own; and in `main.ts`

```ts
bootstrapApplication(App, appConfig).then(() => import("./snow/start.js"))
```

## A season that comes and goes by date

Only if they ask for it. The browser has to decide, by its own clock: a page that was built in November cannot know what day
it is. And it has to decide before anything is painted, or the page flashes from summer to winter.

**Plain HTML**: take `data-season` off `<html>`, and load this first in `<head>`, as an ordinary script. With `type="module"` or `defer` it
would run too late.

```html
<script src="snow/season.js"></script>
```

```js
// snow/season.js: the season, in one place. From 1 December to 6 January, by the clock of whoever is looking
{
  const now = new Date(), day = (now.getMonth() + 1) * 100 + now.getDate()
  if (day >= 1201 || day <= 106) document.documentElement.dataset.season = "winter"
}
```

**Next and React**: `SEASON = "by date"` in `season.ts`. The components know those same dates by themselves (`inSeason()` in `snow.js`); if you want
others, change them in both places. The palette needs the attribute too, so the layout gets the same script, inline:

```tsx
const byDate = `{ const now = new Date(), day = (now.getMonth() + 1) * 100 + now.getDate()
  if (day >= 1201 || day <= 106) document.documentElement.dataset.season = "winter" }`

<html lang="en" data-season={SEASON === "on" ? "winter" : undefined} suppressHydrationWarning>
  <head>{SEASON === "by date" && <script dangerouslySetInnerHTML={{ __html: byDate }} />}</head>
```

`suppressHydrationWarning` belongs to it: the browser then has an attribute that the server did not send. It holds for `<html>` only, not
for what is in it.

To see the other half of the year, change the computer's clock, or the dates in the script for a moment. Look at both.

## React without TypeScript, or older than 18

- **No TypeScript**: call the file `snow.jsx` and take the types out of it: the two lines that begin with `type`, the `type` import, what
  stands after a colon in the parameters, and `<HTMLCanvasElement>`. `snow.d.ts` can stay behind.
- **React 16 or 17** has no `useSyncExternalStore`. Use `start.js` in an effect of the root component, `useEffect(() => { import("./snow/start.js") }, [])`,
  with the marks as in HTML. An effect runs after React has taken over the page, so the two do not get into each other's way.

## Web components

`letItSnow` does not look into a shadow root. Put a canvas there yourself, and link `snow.css` inside the shadow root as well:

```js
import { lieOn } from "./snow.js"
const canvas = document.createElement("canvas")
canvas.className = "snow-cap"
canvas.setAttribute("aria-hidden", "true")
card.append(canvas) // the box inside the shadow root that snow lies on
const { stop } = lieOn(canvas, { deep: 13, seed: 4 })
```
