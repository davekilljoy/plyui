# Motion in Ply UI

## Local content changes in 0.3.4

Use ContentTransition around the changing fragment and set contentKey to a stable identity. The preset is replace, forward, back, crossfade, expand, reflow, shared, success or remove. For plain HTML create a Ply.ContentTransition(element) controller and call update(change, preset) around a synchronous edit. Dispose the controller when done.

Forward and back mirror in RTL. The incoming element remains the live DOM. For eligible display content a temporary inert copy fades out and is cleared on completion or interruption. Interactive and media-heavy subtrees use entrance motion alone. Shared and reflow measure data-ply-layout descendants, with container geometry as the fallback. Avoid applying multiple motion systems to the same node. Reduced motion, data-motion="off", navigation in progress and missing Web Animations support bypass local effects. Keep commit, focus and cancellation independent of animation completion.

## Collections and recovery

Keep the list in place during a refresh. Use the shared entrance timing for feedback, empty results, selection tools and undo. Mealtable and Cinema key each moving shelf item inside LayoutGroup so reordering follows the surviving content. On reduced motion or an explicit motion override, feedback appears immediately. Restore scroll instantly and focus with preventScroll after the destination commits.

## Application structure

An inline DetailPane uses a short width and opacity transition when its toggle changes state. A second activation reverses the running animation. On a change of presentation, keep the editor mounted and transfer focus only if the pane was active. Sheets and pages use the shared dialog motion. With reduced motion or unavailable Web Animations support the new inline state takes effect immediately.

AdaptiveToolbar measures available space before moving actions to More. The disclosure enters as a single group. Preserve focus across changes in available width, and test Escape with the toolbar inside a dialog. In DockGroup, reserve space for the primary control before expanding it. Keep the exit reachable and mark only optional sibling docks as secondary.

Try [image transitions](http://127.0.0.1:18446/#transitions), [flourishes](http://127.0.0.1:18446/#flourish), [accordion](http://127.0.0.1:18446/#disclosure) or [sorting](http://127.0.0.1:18446/#data-table) on the local catalog. The Motion switch at the top honors reduced motion. Each Code panel contains a separate live React example.

## Choose the smallest effect that communicates the event

| Event | Core API | What changes |
| --- | --- | --- |
| Expand, collapse or reverse | Accordion and Disclosure, or `core(root)` on details.ply-details | Height starts from the visible frame. The row releases its measured height afterward. Put data-ply-single on the group to close peers. |
| A user moves between views | Tabs, RadioGroup | The indicator follows label position and width. The list variant moves vertically. |
| A measurement changes | AnimatedNumber or numberDisplay | Continue from the displayed number. Announce the destination only. Use actual values immediately on a slider. |
| An action takes time | AsyncButton or asyncAction | Pass an async function that accepts AbortSignal and rejects on error. Pending prevents double submission. A failure offers retry. |
| Compare two views | Compare or compare | The divider follows a native range control. Allow keyboard precision and vertical page scroll on phones. |
| Artwork changes | TransitionImage or reveal | Ripple refracts outward. Dissolve uses a grain field. Flute bends vertical strips. Prism separates color channels along a diagonal edge. |
| Confirm a press | Button effect or data-ply-fx | Glint sweeps across the control. Pulse and Spark originate at the pointer. Silk creates a soft moving ribbon. Use these selectively. |

### React

```tsx
import { Button, TransitionImage } from '@davekilljoy/plyui/react'
import '@davekilljoy/plyui/styles.css'

// Inside a Ply root, with index controlled by the application
<TransitionImage images={covers} index={index} effect="flute" />
<Button kind="solid" effect="glint" onClick={save}>Save</Button>
```

Each cover is an object with src and alt. Use loaded images that the browser permits a canvas to read. The generated starter includes sample covers for the transitions and compare recipes. Supply your own URLs in a host app.

### Native DOM

```js
import { core, reveal, stopEffects } from '@davekilljoy/plyui/core'
import '@davekilljoy/plyui/core.css'

const dispose = core(root)
const stage = root.querySelector('.ply-transition')
// Use sibling img elements with only the initial one visible.
reveal(stage, 1, 'ripple', 0.35, 0.5)
// When unmounting
stopEffects(stage)
dispose()
```

The effect module is part of core. It compiles the original shaders on first use, shares one WebGL2 canvas, caps the drawing buffer at 480,000 pixels and stops rendering at rest. Starting another effect takes over that canvas. The earlier host retains the committed state. A repeated image change on the same host uses its current frame as the next source. If WebGL2 or texture access is unavailable, the destination appears with a short opacity transition where supported. Reduced motion shows the destination directly. No microphone or camera data enters the shader.

## Review notes

The first sweep caught platform glyphs in sort, reorder and playback controls, height jumps in disclosure rows, motion that snapped in vertical navigation, overly tall mobile records, overlapping controls at small widths, automatic keyboard activation in the drawer and missing failure feedback. The resulting controls use SVG icons, stable targets, a narrower table layout and explicit pending and recovery states.

Run `npm test` to include interruption and keyboard tests, three browser engines, simulated touch and a forced no-WebGL2 path in Chromium. Set `PLY_TEST_URL` to your local playground URL to exercise the served build and compare its bytes. Check performance on actual phones for any app that uses large textures repeatedly. Browser emulation cannot measure a phone's GPU, thermal behavior or screen reader.

### Component coverage and app responsibilities

| Need | What Ply handles | What the host supplies |
| --- | --- | --- |
| Large records | VirtualGrid renders a fixed-height window with overscan and sticky leading columns. DataTable supports sorting, filters and external pagination. | Rows, keys, widths, network loading and any nonvirtualized export or accessible paged view. |
| Selection | Combobox, MultiSelect, DatePicker and DateRangePicker include keyboard controls and accessible names. | Stable option labels, valid civil days, validation and persistence. |
| Transfers | UploadQueue tracks queued, active, cancelled, failed and completed jobs. | Upload transport, progress and abort handling. The demo never sends files. |
| Gestures | ReorderList supports handles, arrows and Escape. Bottom sheets accept drag, flick, snap points and keyboard resizing. | Stable unique row labels and the appropriate snap heights. |
| Chat | useStreamingChat consumes an async iterable, keeps partial responses on stop and retries the last prompt. | Model API, authorization, durable history and transcription. |
| Navigation | PageTransition handles route focus and local movement. transitionPage optionally animates native document snapshots. | Routing, browser history, scroll restoration, data readiness and titles. |

## Reference review

The shortened repository names below are inferred matches. These are references for design decisions. None were added as runtime dependencies.

- [affectUI](https://github.com/flohoeller/affectui) and [its catalog](https://affectui.com/) informed visible pending and recovery states. [Motion Primitives](https://motion-primitives.com/) and [Animate UI](https://animate-ui.com/) informed interruptible disclosure, moving selection and number changes.
- [Motion](https://github.com/motiondivision/motion), [Ola](https://github.com/franciscop/ola), [Anime.js](https://github.com/juliangarnier/anime), [TweenJS](https://github.com/CreateJS/TweenJS) and [Shifty](https://github.com/jeremyckahn/shifty) were references for layout movement, interpolating a new target from the current frame and keeping duration and easing intentional.
- [Libraries.dev](https://libraries.dev/), [React Bits](https://reactbits.dev/), [Cult UI](https://www.cult-ui.com/) and [Aceternity UI](https://ui.aceternity.com/) suggested a bounded shader surface, deliberate contact feedback and direct comparison. Keep text and input in the DOM.
- [Konva](https://github.com/konvajs/konva), [Two.js](https://github.com/jonobr1/two.js) and [Lume](https://github.com/lume/lume) are candidates for editor canvases or 3D scenes. A small fragment shader is enough for the current image transitions.
- [Lottie Web](https://github.com/airbnb/lottie-web), [Motion Canvas](https://github.com/motion-canvas/motion-canvas), [gifenc](https://github.com/mattdesl/gifenc), [Remotion skills](https://github.com/remotion-dev/skills) and [Manim](https://github.com/ManimCommunity/manim) fit authored animation, export or explanatory sequences. Ordinary controls should remain interruptible and available without those tools.


### React motion patterns

- [Shared layout](index.html?component=shared-layout#playground) uses `LayoutGroup`. Place the group around the updating views and give matching surfaces the same `data-ply-layout` value. Use unique keys within each view and reserve a wrapper for transforms. Before the group updates, it measures current positions including interrupted animations. Changes entirely inside a descendant that do not render the group need their own group closer to the state.
- [Motion list](index.html?component=motion-list#playground) uses `MotionList` with stable string keys. Removed rows become inert while collapsing. Restoring the key during that transition reverses it. Keep undo history and keyboard focus handling in the consuming view.
- [Bottom sheet](index.html?component=bottom-sheet#playground) uses `Dialog sheet="bottom"`. The drag handle owns pointer capture. The body keeps native scrolling and the header keeps a keyboard-accessible dismiss control.


### Optional page navigation

Start with [the page demo](index.html?component=page-transition#playground). For a complete mobile drill-in see [Mealtable](examples/apps/index.html?app=mealtable#recipes). The recipe example pushes a history entry, restores list position and card focus on Back, and accepts direct recipe links. Its recipe indices refer to local fixtures. Use durable IDs in a real router.

1. Keep a single mounted `PageTransition` around the changing route outlet. Pass the route identity as `pageKey`. Changing React's `key` on the wrapper itself would discard the previous measurements. Keep headers and tab bars outside it.
2. Choose `forward` for a detail push, `back` for a pop and `replace` for peers. Use `effect="fade"` for a quieter change or `effect="none"` for immediate updates. Place `data-page-focus="" tabIndex={-1}` on the destination heading. Use `focus={false}` when the router owns focus.
3. For native same-document snapshots, call `transitionPage(scope, commit, direction)` on a connected element under Ply. Load data first. The callback must commit the destination DOM before returning or resolving. With a React click handler, `flushSync` is useful for an already prepared synchronous state change. Keep history and business actions outside this callback. A newer navigation can supersede a pending visual commit. The returned promise tracks the DOM update. Navigation never needs to wait on an animation timer.
4. Give matching artwork a unique CSS `view-transition-name` on both screens and a matching `data-ply-layout` key for the local fallback. Give stable chrome its own unique name when using native snapshots. Avoid a second transition if the router already takes snapshots. Native transitions affect the document and should be reserved for an actual screen change. Embedded examples use only the local wrapper.
5. Without native snapshots, the callback still runs and the wrapper provides a short entrance. Reduced motion, disabled motion and absence of Web Animations retain immediate navigation. Test direct entry, rapid Back, Forward, reload, focus return and a partially scrolled list.

Run `node navigation.test.mjs` for the mobile navigation matrix. `PLY_ROUTE_URL` can point to the served Mealtable example. Run `node extensions.test.mjs` for input, stream, upload, grid and gesture checks.

## Scrolling

The native viewport drives edge opacity, separation and title state over 36 pixels by default. A single animation frame samples the latest position, including reversal. Keep the compact bar in flow while the large title leaves with the content. Reduced motion removes title scaling and translation. Blur falls back to a gradient and forced colors suppress decorative fades. Use `node scroll.test.mjs` after building to check the scroll examples.
