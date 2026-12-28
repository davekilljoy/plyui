---
name: ply-ui
description: Build or review React and plain HTML interfaces with Ply UI. Search the catalog, choose a layout, integrate recipes, and verify interaction and accessibility.
---

# Ply UI

Use a checkout of [Ply UI](https://github.com/davekilljoy/plyui) that matches the app's version. Run commands from its root. Read the consuming project's instructions before editing it.

## Plan the screen

1. Identify the user's primary task, the content they need to see first, the primary action and the state that should survive Back or reload.
2. Run `node find.mjs --experience` and `node find.mjs --composition`. Inspect a match with `node find.mjs --composition CollectionBrowser` or another listed name. Compare the desktop and phone examples in `examples/apps/shots/`.
3. Search by intent with `node find.mjs table` or `node find.mjs --html table`. Read `node find.mjs --get radar` for an example of a full recipe. Use the component IDs, supported frameworks and setup instructions in `catalog.json`.

## Compose and integrate

- Put the primary action in the header. Let search collapse to a labelled button when space is tight. Combine related filters and keep sorting and view options together. Check how soon the user reaches real content on a phone.
- Prefer the library's type, spacing, color tokens and focus styles. Keep domain data, labels and actions in the consuming app. For a missing reusable behavior, extend the shared component with a documented API and a test.
- React apps import `@davekilljoy/plyui/styles.css` and use `Ply` from `@davekilljoy/plyui/react`. For a new example, use the plan format in README.md and `node compose.mjs create plan.json new-folder` after building. Verify with `node compose.mjs verify plan.json new-folder`.
- In HTML, wrap the recipe in `.ply`, mount the stable root once, then run setup. Scope IDs and radio groups. Dispose listeners before replacement. Connect sample callbacks to real app actions. Render untrusted values as text.
- Keep filtering and detail routes shareable when the app supports URLs. Restore focus and scroll after returning. Follow [motion guidance](../../MOTION.md) and respect reduced motion.

## Verify

Check phone and desktop widths, keyboard navigation, visible focus, empty and error states, long text and Back. Test with real interactions. Run the app's checks. For library changes run `npm ci`, `npx playwright install chromium firefox webkit` and `npm test`. Regenerate screenshots for changed examples. Keep personal records and third-party artwork out of fixtures.
