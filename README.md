# Ply UI

Ply UI is a component library for React and plain HTML. Its playground lets you try a control, inspect the markup and see it in a working app. An agent can search the same catalog, select a layout and generate a project you can run locally.

[Download v0.3.5](https://github.com/davekilljoy/plyui/releases/tag/v0.3.5) · [Catalog](https://github.com/davekilljoy/plyui/blob/v0.3.5/catalog.json) · [Agent guide](https://github.com/davekilljoy/plyui/blob/v0.3.5/skills/ply-ui/SKILL.md) · [Motion](https://github.com/davekilljoy/plyui/blob/v0.3.5/MOTION.md) · [MIT license](https://github.com/davekilljoy/plyui/blob/v0.3.5/LICENSE)

![Movie Night, an example of a touch-friendly gallery built with Ply UI](https://raw.githubusercontent.com/davekilljoy/plyui/v0.3.5/examples/apps/shots/cinema-desktop.png)

## Explore the playground

Download and extract [the playground ZIP](https://github.com/davekilljoy/plyui/releases/download/v0.3.5/plyui-playground-0.3.5.zip). Open `Ply UI.html` with the adjacent folders intact. For a local HTTP version run `node serve.mjs` and visit [the playground](http://127.0.0.1:18446/).

The catalog includes 124 React examples, 87 of them with HTML recipes, eight layout guides and nine sample apps. Try Movie Night for an immersive gallery or Cellar for a searchable collection with tasting profiles. Examples use local demo data.

## Add Ply UI to a project

Upgrading from the 0.3.4 GitHub package? Update your imports to `@davekilljoy/plyui` and set your composition plan version to `0.3.5`.

For React projects, use React 19. You can also install the [prebuilt package from GitHub](https://github.com/davekilljoy/plyui/releases/download/v0.3.5/plyui-0.3.5.tgz).

```sh
npm install @davekilljoy/plyui
```

```tsx
import { Ply, Button } from "@davekilljoy/plyui/react"
import "@davekilljoy/plyui/styles.css"

export function SaveAction({ save }: { save: () => void }) {
  return <Ply theme="light"><Button onClick={save}>Save</Button></Ply>
}
```

For plain HTML, download [styles.css](https://github.com/davekilljoy/plyui/releases/download/v0.3.5/styles.css) and [ply.global.js](https://github.com/davekilljoy/plyui/releases/download/v0.3.5/ply.global.js) from the same release. Keep [the license](https://github.com/davekilljoy/plyui/blob/v0.3.5/LICENSE) and [icon notices](https://github.com/davekilljoy/plyui/blob/v0.3.5/docs/icons-license.txt) with your distribution.

```html
<link rel="stylesheet" href="styles.css">
<main class="ply" id="app">
  <!-- Paste an HTML recipe here. -->
</main>
<script src="ply.global.js"></script>
<script>
  const root = document.getElementById("app")
  const dispose = Ply.mount(root)
  // Run the recipe's setup here. Call dispose() before replacing the root.
</script>
```

### Artwork inspection

Use `zoomLabel="Zoom"` on React `ArtworkCard` or `data-zoom-label="Zoom"` on HTML `data-ply-artwork`. Tap or click the image to zoom in place. On hover, a + or − shows the available action. With keyboard focus, press Enter or Space to toggle, use arrow keys to pan and press Escape to reset. The accessible name includes the label and the image description. Images that open another view keep their navigation action.

## Work from source

Use Node.js 24 or newer. In a clone of this repository, run

```sh
npm ci
npm run build
npm start
```

Open http://127.0.0.1:18446/ for the interactive docs. Set `PLY_PORT` before starting if that port is in use. The build generates `dist/`, `Ply UI.html`, `catalog.json` and the example bundles. The checked-in screenshots let the catalog build without a browser.

### Search and compose

```sh
node find.mjs --html table
node find.mjs --get radar
node find.mjs --composition CollectionBrowser
node find.mjs --experience
```

To generate a React example, save this as `plan.json` and run `node compose.mjs create plan.json my-app`. Use a new directory. Run `node compose.mjs verify plan.json my-app` to check for drift in the generated files.

```json
{
  "version": "0.3.5",
  "theme": "light",
  "sections": [
    { "id": "chart", "span": "half" },
    { "id": "radar", "span": "half" }
  ]
}
```

### Contribute

Run `npx playwright install chromium firefox webkit` and `npm test`. When changing the examples, build first and run `npm run screenshots` to refresh their previews. Review the desktop and phone images before committing. Keep real records, credentials and unlicensed artwork out of sample apps.

Ply UI is released independently of apps that use it, including [Keeper](https://github.com/davekilljoy/keeper). The project uses the [MIT license](https://github.com/davekilljoy/plyui/blob/v0.3.5/LICENSE). See [third-party notices](https://github.com/davekilljoy/plyui/blob/v0.3.5/NOTICES.md) for fonts, icons and bundled dependencies.
