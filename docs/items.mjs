import {structures} from "./structure.mjs";
import * as icons from "lucide";
export function icon(key, size = 18) {
  const body = icons[key]
    .map(
      ([tag, attrs]) =>
        `<${tag} ${Object.entries(attrs)
          .map(([k, v]) => k + '="' + v + '"')
          .join(" ")}/>`,
    )
    .join("");
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
}
const btn = (label, kind = "", glyph = "") =>
  `<button type="button" class="ply-btn" data-kind="${kind}" ${kind === "solid" ? 'data-ply-fx="glint"' : ""}>${glyph ? icon(glyph) : ""}${label}</button>`;
const circle = (glyph, label, extra = "") =>
  `<button type="button" class="ply-btn" data-icon data-kind="quiet" aria-label="${label}" ${extra}>${icon(glyph, 19)}</button>`;
export const dialogHead = (title, id) =>
  `<div class="ply-dialog-head"><h2 id="${id}">${title}</h2>${circle("X", "Close", "data-ply-dismiss").replace("ply-btn", "ply-btn ply-dismiss")}</div>`;
const badge = (label, tone = "") =>
  `<span class="ply-badge" data-tone="${tone}">${label}</span>`;
const segments = (name, choices) =>
  `<div class="ply-segments" role="group" aria-label="${name}">${choices.map((choice, i) => `<label><input type="radio" name="${name}" value="${choice}" ${!i ? "checked" : ""}>${choice}</label>`).join("")}</div>`;
export const items = [];
let group = "Extended";
const add = (id, name, glyph, note, html, setup = "", tags = "") =>
  items.push({ id, name, glyph, group, note, html, setup, tags });
add(
  "player",
  "Media player",
  "Disc3",
  "Keep transport controls visible. Let the cover supply the color.",
  `<div class="ply-player">
 <span class="ply-art" style="background-image:url('cover.svg')" aria-hidden="true"></span>
 <div><strong>Amber Coast</strong><small>Ply Studio · 01</small>
 <div style="display:flex;gap:4px;margin-top:12px">
 ${circle("RotateCcw", "Back 5 seconds", 'data-skip="-5"')}
 <button type="button" class="ply-btn" data-ply-fx="pulse" data-kind="solid" data-icon data-play aria-label="Play"><span data-state="play">${icon("Play")}</span><span data-state="pause" hidden>${icon("Pause")}</span></button>
 ${circle("RotateCw", "Forward 5 seconds", 'data-skip="5"')}
 </div></div>
 <footer><output aria-live="off" data-elapsed>0:00</output><input aria-label="Playback position" class="ply-range" type="range" min="0" step="0.1" value="0"><output aria-live="off" data-duration>0:00</output></footer>
 <audio src="sample.wav" preload="metadata"></audio>
 <span role="status" style="grid-column:1/-1"></span>
</div>`,
  `const stop = ui.player(root.querySelector('.ply-player'))
// Call stop() when unmounting. Supply your own cover.svg and sample.wav.`,
  "artwork audio transport seek scrubber",
);
add(
  "chart",
  "Bar chart",
  "ChartNoAxesColumn",
  "Inspect each day by touch, hover or arrow key.",
  `<div class="ply-chart" role="group" aria-label="Listening time by weekday"></div>`,
  `const days = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']
const minutes = [32,54,42,79,58,92,68]
ui.bars(root.querySelector('.ply-chart'), days.map((label,i) => ({label, value:minutes[i]})), n => n+' min')`,
  "data visualization statistics",
);
group = "Core";
add(
  "buttons",
  "Buttons",
  "MousePointer2",
  "One primary action. A short press confirms contact.",
  `${btn("New", "solid", "Plus")}${btn("Export", "", "Download")}${btn("Cancel", "quiet")}<output aria-live="polite"></output>`,
  `root.querySelectorAll('button').forEach(b => b.onclick = () => {
 root.querySelector('output').textContent = b.textContent+' selected'
})`,
  "actions primary secondary",
);
add(
  "switch",
  "Switch",
  "ToggleLeft",
  "Apply a setting immediately and keep the label steady.",
  `<label class="ply-choice" style="display:flex;justify-content:space-between">Normalize volume<input role="switch" class="ply-switch" type="checkbox" checked></label>
<label class="ply-choice" style="display:flex;justify-content:space-between">Crossfade tracks<input role="switch" class="ply-switch" type="checkbox"></label>`,
  "",
  "toggle settings",
);
add(
  "segment",
  "Segmented control",
  "PanelTop",
  "Slide the selection between mutually exclusive views.",
  segments("Period", ["Day", "Week", "Month"]),
  "",
  "filter radio group",
);
add(
  "range",
  "Slider",
  "SlidersHorizontal",
  "Show the value while dragging. Arrow keys fine-tune it.",
  `<label class="ply-field">Volume <output>65%</output><input class="ply-range" type="range" value="65" aria-label="Volume" aria-valuetext="65%"></label>`,
  `const slider = root.querySelector('input')
slider.oninput = () => {
 slider.setAttribute('aria-valuetext',slider.value+'%')
 root.querySelector('output').value = slider.value+'%'
}`,
  "range scrubber",
);
add(
  "field",
  "Text field",
  "TextCursorInput",
  "Keep the label visible. Explain errors beside the field.",
  `<label class="ply-field">Playlist name<input class="ply-input" placeholder="Sunday morning" required maxlength="40" aria-describedby="name-rule"><small id="name-rule">Enter a name up to 40 characters.</small></label>`,
  "",
  "validation input form",
);
add(
  "select",
  "Select",
  "ChevronsUpDown",
  "Use the device picker for a short list of choices.",
  `<label class="ply-field">Audio quality<select class="ply-input"><option>Automatic</option><option>High</option><option>Lossless</option></select></label>`,
  "",
  "dropdown form",
);
add(
  "checkbox",
  "Checkbox",
  "SquareCheck",
  "Combine independent options with generous label targets.",
  `<label class="ply-choice"><input type="checkbox" checked> Include cover art</label><br><label class="ply-choice"><input type="checkbox"> Include credits</label>`,
);
add(
  "radio",
  "Radio group",
  "CircleDot",
  "Keep all alternatives visible for important choices.",
  `<div role="radiogroup" aria-label="Output device"><label class="ply-choice"><input type="radio" name="device" checked>Studio speakers</label><br><label class="ply-choice"><input type="radio" name="device">Headphones</label></div>`,
);
add(
  "chips",
  "Filter chips",
  "ListFilter",
  "Let people combine filters without opening a menu.",
  `<div role="group" aria-label="Genres">${["Ambient", "Soul", "Jazz"].map((name, i) => `<button class="ply-chip" type="button" aria-pressed="${!i}">${name}</button>`).join(" ")}</div>`,
  `root.querySelectorAll('button').forEach(b => b.onclick = () => {
 b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed') !== 'true'))
})`,
  "toggle tags multi select",
);
add(
  "tabs",
  "Tabs",
  "PanelsTopLeft",
  "Move with arrow keys, Home and End. Keep context in place.",
  `<div role="tablist" class="ply-tabs" aria-label="Library">
 <button type="button" role="tab" id="recent" aria-selected="true" aria-controls="plays">Recent</button>
 <button type="button" role="tab" id="saved" aria-selected="false" aria-controls="favorites">Saved</button>
</div>
<p id="plays" role="tabpanel" tabindex="0" aria-labelledby="recent">Amber Coast · 2 minutes ago</p>
<p id="favorites" role="tabpanel" tabindex="0" aria-labelledby="saved" hidden>Northbound · 12 tracks</p>`,
  "",
  "navigation",
);
add(
  "disclosure",
  "Accordion",
  "ChevronDown",
  "Expand a row, then switch directly to another. Tap again to collapse.",
  `<div class="ply-accordion" data-ply-single>
<details class="ply-details"><summary>Recording credits</summary><div class="ply-detail-body">Composed, recorded and mixed by Ply Studio.</div></details>
<details class="ply-details"><summary>Audio format</summary><div class="ply-detail-body">Mono WAV · 16-bit PCM · 22.05 kHz</div></details>
<details class="ply-details"><summary>Offline playback</summary><div class="ply-detail-body">The full track travels with this catalog, so you can listen without a connection.</div></details>
</div>`,
  "",
  "accordion disclosure details",
);
add(
  "badge",
  "Status badges",
  "BadgeCheck",
  "Pair every color with a legible state.",
  badge("Synced", "good") +
    " " +
    badge("Pending", "active") +
    " " +
    badge("Offline") +
    " " +
    badge("Failed", "error"),
  "",
  "tag label",
);
add(
  "progress",
  "Progress",
  "LoaderCircle",
  "Reserve the space and announce meaningful milestones.",
  `<label class="ply-field">Export <progress class="ply-progress" max="100" value="60"></progress></label><p><output>60%</output></p>${btn("Advance demo")}`,
  `const p = root.querySelector('progress')
root.querySelector('button').onclick = () => {
 p.value = p.value === 100 ? 0 : p.value + 20
 root.querySelector('output').value = p.value+'%'
}`,
  "loading",
);
add(
  "skeleton",
  "Skeleton",
  "AlignLeft",
  "Match the content footprint and let the pulse settle.",
  `<div role="status" aria-label="Loading track" style="display:grid;gap:13px"><span class="ply-skeleton" style="width:75%"></span><span class="ply-skeleton" style="width:45%"></span></div>`,
  "",
  "placeholder loading",
);
group = "Extended";
for (const sheet of [false, true]) {
  const key = sheet ? "sheet" : "dialog";
  add(
    key,
    sheet ? "Side sheet" : "Dialog",
    sheet ? "PanelRightOpen" : "AppWindow",
    sheet
      ? "Reveal secondary settings without losing the page."
      : "Reserve a focused decision for actions with consequences.",
    `<button type="button" class="ply-btn" data-ply-open="demo-${key}">${sheet ? "Playback settings" : "Clear queue…"}</button>
 <dialog id="demo-${key}" class="ply-dialog ply-surface" aria-labelledby="${key}-title" ${sheet ? 'data-side="end"' : ""}>
 ${dialogHead(sheet ? "Playback settings" : "Clear the queue?", key + "-title")}
 <div class="ply-dialog-body">
 ${sheet ? '<label class="ply-choice"><input type="checkbox" role="switch" class="ply-switch">Repeat playlist</label>' : "<p>Saved tracks will stay in your library.</p>"}
 </div>${sheet ? "" : '<form method="dialog" class="ply-dialog-foot"><button class="ply-btn" data-kind="danger" value="clear">Clear queue</button></form>'}</dialog><output></output>`,
    sheet
      ? ""
      : `const dialog = root.querySelector('dialog')
dialog.onclose = () => {
 root.querySelector('output').value = dialog.returnValue === 'clear' ? 'Demo queue cleared' : ''
 dialog.returnValue = ''
}`,
    "overlay modal drawer",
  );
}
add(
  "command",
  "Command palette",
  "Command",
  "Filter the list, then press Enter or choose with arrows.",
  `<button type="button" class="ply-btn" data-ply-open="commands">${icon("Search")} Find a command</button>
<dialog class="ply-dialog ply-surface" id="commands" aria-labelledby="command-title">${dialogHead("Commands", "command-title")}<form method="dialog" class="ply-command ply-dialog-body">
<input class="ply-input" type="search" placeholder="Search commands" aria-label="Search commands" autofocus>
${["New playlist", "Show queue", "Open settings"].map((t) => `<button data-item value="${t}">${t}</button>`).join("")}
<p data-empty hidden>No matches. Try “queue”.</p></form></dialog><output></output>`,
  `const d = root.querySelector('dialog')
d.onclose = () => {
 root.querySelector('output').value = d.returnValue ? 'Selected '+d.returnValue : ''
 d.returnValue = ''
}`,
  "search shortcuts",
);
add(
  "queue",
  "Reorder list",
  "ListOrdered",
  "Drag a handle or use the arrow buttons. Escape cancels an active drag.",
  `<ol class="ply-queue" data-reorder>${["Amber Coast", "Northbound", "Low Tide"].map((t) => `<li><span><span data-grab aria-hidden="true">${icon("GripVertical")}</span>${t}</span>${circle("ArrowUp", "Move " + t + " up", 'data-by="-1"')}${circle("ArrowDown", "Move " + t + " down", 'data-by="1"')}</li>`).join("")}</ol><output></output>`,
  `root.querySelectorAll('button').forEach(b => b.onclick = () => {
 const item = b.closest('li')
 const moved = ui.moveItem(item,Number(b.dataset.by))
 root.querySelector('output').value = moved ? item.innerText+' moved to '+([...item.parentElement.children].indexOf(item)+1) : 'Already at the edge'
})`,
  "playlist sort",
);
add(
  "toast",
  "Toast",
  "Bell",
  "Confirm a small action without stealing focus.",
  `${btn("Save to library", "", "Bookmark")}<div class="ply-toast" role="status"></div>`,
  `let timeout
root.querySelector('button').onclick = () => {
 const region = root.querySelector('[role=status]')
 ui.notify(region,'Saved to your library')
 clearTimeout(timeout)
 timeout = setTimeout(() => ui.dismiss(region),4000)
}`,
  "notification feedback",
);
add(
  "steps",
  "Task steps",
  "ListChecks",
  "Separate completed work from the next decision.",
  `<ol class="ply-steps"><li><span>Read metadata</span>${badge("Done", "good")}</li><li aria-current="step"><span>Review matches</span>${badge("Review", "active")}</li><li><span>Import tracks</span>${badge("Waiting")}</li></ol>`,
  "",
  "agent workflow approval timeline",
);
add(
  "table",
  "Basic table",
  "Table2",
  "Align durations and keep comparison rows compact.",
  `<table class="ply-table" aria-label="Track times"><thead><tr><th>Title</th><th>Artist</th><th>Time</th></tr></thead><tbody><tr><td>Amber Coast</td><td>Ply Studio</td><td>0:24</td></tr><tr><td>Northbound</td><td>Arden</td><td>3:14</td></tr><tr><td>Low Tide</td><td>Vale</td><td>4:02</td></tr></tbody></table>`,
  "",
  "dashboard list",
);
add(
  "empty",
  "Empty state",
  "Inbox",
  "Offer a specific way to begin.",
  `<div class="ply-empty"><strong>No playlists yet</strong><p>Group your favorite tracks for later.</p>${btn("Create playlist", "solid", "Plus")}</div>`,
  `root.querySelector('button').onclick = () => {
 const status = document.createElement('p')
 status.tabIndex = -1
 status.textContent = 'Untitled playlist · 0 tracks'
 root.replaceChildren(status)
 status.focus()
}`,
  "first run onboarding",
);

add(
  "popover",
  "Popover",
  "MessageSquare",
  "Show supporting information and dismiss with Escape.",
  `<button type="button" class="ply-btn" popovertarget="about-audio">Audio format</button><div class="ply-popover" id="about-audio" popover><strong>Lossless audio</strong><p>Full detail with larger files.</p><button class="ply-btn" type="button" popovertarget="about-audio" popovertargetaction="hide">Got it</button></div>`,
  "",
  "overlay help",
);

group = "Compositions";
add(
  "page-header",
  "Page header",
  "PanelTop",
  "Reserve the primary action in the header. Mark only redundant text on named icon buttons with data-action-label. A HeaderSearch in the search slot can collapse to an icon when the field has less than minWidth available.",
  `<div class="ply-pagehead" data-priority-header><div class="ply-pagehead-title"><h2>Recordings</h2><p>Studio archive · 8 sessions</p></div>
<div class="ply-toolbar"><button type="button" class="ply-btn" aria-label="Export CSV">${icon("Download")}<span data-action-label>Export CSV</span></button><div data-primary-action><button class="ply-btn" data-kind="solid" data-ply-open="new-session">${icon("Plus")}New session</button></div></div></div>
<dialog class="ply-dialog ply-surface" id="new-session" aria-labelledby="session-title">${dialogHead("New session", "session-title")}<form id="session-entry" class="ply-dialog-body" method="dialog"><label class="ply-field">Session name<input class="ply-input" required autofocus></label></form><div class="ply-dialog-foot"><button form="session-entry" value="create" class="ply-btn" data-kind="solid">Create</button></div></dialog><output></output>`,
  `const dialog = root.querySelector('dialog')
const names = Array.from({length:8},(_,i) => 'Session '+(i+1))
dialog.onclose = () => {
 if(dialog.returnValue==='create'){
  const name = dialog.querySelector('input').value.trim()
  if(name) names.push(name)
  root.querySelector('output').value = name ? name+' created' : 'Enter a name'
  root.querySelector('.ply-pagehead p').textContent = 'Studio archive · '+names.length+' sessions'
 }
 dialog.returnValue = ''
}
root.querySelector('button').onclick = () => {
 const a = document.createElement('a')
 const lines = names.map(n => '"'+n.replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"')
 a.href = URL.createObjectURL(new Blob(['Session\\n'+lines.join('\\n')],{type:'text/csv'}))
 a.download = 'recordings.csv'
 a.click()
 setTimeout(() => URL.revokeObjectURL(a.href),1000)
}`,
  "breadcrumbs toolbar actions",
);
add(
  "data-table",
  "Data table",
  "TableProperties",
  "Search the archive or sort by a column. On phones, use the sort picker.",
  `<div class="ply-data-host" role="group" aria-label="Recordings"></div>`,
  `const rows = [
 ['Amber Coast','Ply Studio',24,'Ready'],['Northbound','Arden',194,'Ready'],['Low Tide','Vale',242,'Draft'],['White Pines','Eden',83,'Ready'],['Field Notes','Mira',190,'Draft'],['Soft Hours','Ply Studio',99,'Ready'],['Mile End','Vale',391,'Draft'],['July','June',220,'Ready']]
const table = ui.dataTable(root.querySelector('.ply-data-host'), [
 {name:'Recording',value:r=>r[0]}, {name:'Artist',value:r=>r[1]},
 {name:'Duration',value:r=>r[2],format:r=>Math.floor(r[2]/60)+':'+String(r[2]%60).padStart(2,'0')},
 {name:'Status',value:r=>r[3],tone:r=>r[3]==='Ready'?'good':'neutral'}
], rows, 4)
// table.update(newRows) preserves search and sort. Call table.destroy() on unmount.`,
  "responsive sort pagination search filter",
);
add(
  "split",
  "List and detail",
  "Columns2",
  "Browse on the left and edit on the right. The editor moves below the list in a narrow panel.",
  `<div class="ply-split"><div>
<div class="ply-tabs" role="tablist" aria-label="Playlists" aria-orientation="vertical">
${["Morning", "Travel", "Focus"].map((t, i) => `<button type="button" role="tab" class="ply-btn" id="list-${i}" aria-controls="editor-${i}" aria-selected="${i === 0}">${t}</button>`).join("")}</div>
${["Morning", "Travel", "Focus"].map((t, i) => `<div role="tabpanel" id="editor-${i}" aria-labelledby="list-${i}" ${i ? "hidden" : ""}><strong>${t} · ${i + 5} tracks</strong><p><label class="ply-choice"><input type="checkbox" role="switch" class="ply-switch"> Download for offline use</label></p></div>`).join("")}
</div></div>`,
  "",
  "responsive master detail split view",
);
add(
  "form",
  "Settings form",
  "Settings2",
  "Pair related fields when space permits. Give errors and confirmation a stable place.",
  `<form class="ply-form"><div><label class="ply-field">Display name<input class="ply-input" autocomplete="name" value="Alex" required></label><label class="ply-field">Email<input type="email" autocomplete="email" class="ply-input" required placeholder="alex@example.org"></label></div>
<footer class="ply-toolbar"><output></output><button class="ply-btn" type="reset">Reset</button><button class="ply-btn" data-kind="solid">Save changes</button></footer></form>`,
  `const form = root.querySelector('form')
form.onsubmit=e=>{e.preventDefault();ui.flourish(form.querySelector('[data-kind=solid]'),'glint');form.querySelector('output').value='Demo changes saved'}
form.onreset=form.oninput=()=>form.querySelector('output').value=''`,
  "responsive validation",
);

group = "Chat";
add(
  "conversation",
  "Conversation",
  "MessagesSquare",
  "Separate human, assistant and system messages. Keep replies near the composer. This demo runs locally.",
  `<div role="log" class="ply-chat" aria-label="Conversation" tabindex="0"></div>
<form class="ply-composer"><textarea rows="1" aria-label="Message" placeholder="Type a message"></textarea><button type="submit" class="ply-btn" data-icon data-kind="solid" aria-label="Send message">${icon("ArrowUp")}</button></form>`,
  `const log=root.querySelector('[role=log]')
ui.message(log,'system','Studio session started')
ui.message(log,'human','Which track did I save last?')
ui.message(log,'assistant','Amber Coast by Ply Studio. It’s in your Morning playlist.')
const disposeComposer=ui.composer(root.querySelector('form'),text=>{
 ui.message(log,'human',text)
 ui.message(log,'assistant','Message received in this local demo.')
})`,
  "assistant human chat thread system messages streaming",
);
add(
  "inline",
  "Inline card and pills",
  "FileAudio",
  "Keep references in the sentence and actions on the relevant object.",
  `<div class="ply-message" data-author="assistant"><strong>Assistant</strong><p>Found a match in <span class="ply-pill">Morning</span> for <span class="ply-pill">Amber Coast</span>.</p>
<div class="ply-inline">${icon("FileAudio", 24)}<div>Amber Coast.wav<small>24 seconds · WAV</small></div><button class="ply-btn" type="button" data-ply-fx="spark" data-kind="solid" aria-pressed="false"><span>Save</span></button></div><output></output></div>`,
  `const save=root.querySelector('button')
save.onclick=()=>{
 const on=save.getAttribute('aria-pressed')!=='true'
 save.setAttribute('aria-pressed',String(on))
 save.querySelector('span').textContent=on?'Saved':'Save'
 root.querySelector('output').value=on?'Saved to demo library':'Removed from demo library'
}`,
  "chat attachment file badge chip reference",
);
add(
  "suggestions",
  "Reply suggestions",
  "MessageCircle",
  "Offer short replies while leaving the input editable.",
  `<div class="ply-toolbar">${["Summarize", "Show credits", "Play next"].map((x) => `<button class="ply-chip" type="button">${x}</button>`).join("")}</div>
<form class="ply-composer"><textarea rows="1" aria-label="Reply" placeholder="Write a reply"></textarea><button class="ply-btn" type="submit" data-kind="solid">Send</button></form><output></output>`,
  `const field=root.querySelector('textarea')
const off=ui.composer(root.querySelector('form'),text=>root.querySelector('output').value='Demo reply · '+text)
root.querySelectorAll('.ply-chip').forEach(chip=>chip.onclick=()=>{
 field.value=chip.textContent
 field.dispatchEvent(new Event('input'))
 field.focus()
})`,
  "chat composer prompt pills",
);
add(
  "voice",
  "Mic mode and waveform",
  "Mic",
  "The initial waveform is a sample. Live input stays on this device. Stop it anytime or switch tabs to release the mic.",
  `<div class="ply-mic"><div class="ply-wave" aria-hidden="true"></div><div class="ply-toolbar"><button class="ply-btn" type="button" data-mic aria-pressed="false">Use microphone</button><span class="ply-help" role="status">Sample waveform</span></div></div>`,
  `const values=Array.from({length:48},(_,i)=>Math.abs(Math.sin(i*.61)*Math.cos(i*.16))*.9)
ui.waveform(root.querySelector('.ply-wave'),values)
const mic=ui.microphone(root.querySelector('.ply-mic'))
// Call mic.destroy() before unmount. No audio is stored or sent.`,
  "voice audio recording chat speech",
);

group = "Core";
add(
  "transitions",
  "Image transitions",
  "Layers",
  "Choose an effect to change scenes. Tap again mid-transition to reverse it.",
  `<div class="ply-transition"><img src="./dawn.svg" alt="Sunrise over an amber river"><img hidden src="./night.svg" alt="Moonlight over a blue fjord"></div>
<div class="ply-toolbar" role="group" aria-label="Transition effect">${["Ripple", "Dissolve", "Flute", "Prism"].map((name) => `<button type="button" class="ply-btn" data-transition="${name.toLowerCase()}">${name}</button>`).join("")}</div>`,
  `const stage=root.querySelector('.ply-transition')
let index=0
root.querySelectorAll('[data-transition]').forEach(button=>button.onclick=()=>{
 index=1-index
 ui.reveal(stage,index,button.dataset.transition)
})`,
  "webgl2 shader image ripple glass dither prism motion",
);
add(
  "flourish",
  "Button flourishes",
  "Sparkles",
  "Tap anywhere on a control. The pulse and sparks follow the contact point.",
  `<div class="ply-toolbar">${["Glint", "Pulse", "Spark", "Silk"].map((name, i) => `<button class="ply-btn" type="button" data-kind="${i % 2 ? "accent" : "solid"}" data-ply-fx="${name.toLowerCase()}">${icon(["Sun", "CircleDot", "Sparkles", "Waves"][i])}${name}</button>`).join("")}</div>`,
  "",
  "webgl2 shader motion light ripple pulse spark",
);

add(
  "compare",
  "Image comparison",
  "Columns2",
  "Drag the divider or use the arrow keys for a precise comparison.",
  `<div class="ply-compare"><img src="./night.svg" alt="Blue fjord at night"><img src="./dawn.svg" alt="River at sunrise"><input type="range" min="0" max="100" value="50" aria-label="Compare sunrise and moonlight"></div>`,
  `const disposeCompare=ui.compare(root.querySelector('.ply-compare'))`,
  "interactive slider before after drag",
);
add(
  "async",
  "Async button",
  "LoaderCircle",
  "The first save simulates a failure. Retry to see the success state.",
  `<button type="button" class="ply-btn ply-async" data-kind="solid" aria-live="polite">Save changes</button>
<output></output>`,
  `let fail=true
const status=root.querySelector('output')
const disposeAction=ui.asyncAction(root.querySelector('button'),async signal=>{
 status.value=''
 await new Promise(done=>setTimeout(done,850))
 if(signal.aborted)return
 if(fail){fail=false;status.value='Demo connection lost. Try again.';throw Error('Demo failure')}
 fail=true
})`,
  "save loading success failed error retry feedback",
);
add(
  "number",
  "Animated number",
  "Hash",
  "Switch periods quickly. The count continues from the visible value.",
  `<div class="ply-toolbar"><output class="ply-number">128</output><span class="ply-help">plays</span></div>${segments("Playback", ["Day", "Week", "Month"])}`,
  `const display=ui.numberDisplay(root.querySelector('output'),128)
root.querySelector('.ply-segments').onchange=e=>{
 display.update({Day:128,Week:874,Month:3248}[e.target.value])
}
// Call display.destroy() on unmount.`,
  "animated statistic counter interpolation motion",
);
add(
  "sizes",
  "Control sizes",
  "Scaling",
  "Small, medium and large use 28, 32 and 36px heights. Toolbar buttons extend their touch area into the gap.",
  ["Small", "Medium", "Large"]
    .map(
      (label, i) =>
        `<div data-ply-size="${["sm", "md", "lg"][i]}" style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px"><input class="ply-input" aria-label="${label} project" value="${label} project"><button type="button" class="ply-btn" aria-label="Select ${label}" aria-pressed="${i === 1}">Select</button></div>`,
    )
    .join(""),
  "root.querySelectorAll('button').forEach(b=>b.onclick=()=>root.querySelectorAll('button').forEach(c=>c.setAttribute('aria-pressed',String(c===b))))",
  "density sm md lg compact spacing height touch",
);

for (const [id, name, glyph, note, tags] of [
  [
    "calendar-grid",
    "Calendar grid",
    "CalendarDays",
    "Choose a day. The grid uses minutes from midnight and switches to an agenda in narrow containers.",
    "date agenda week day timeline overlap schedule tempo",
  ],
  [
    "calendar-month",
    "Month picker",
    "Calendar",
    "Move between months or select a date. The host owns the selected day.",
    "date week start sunday monday picker calendar",
  ],
  [
    "workspace",
    "Workspace panels",
    "PanelRight",
    "Resize the window. Side panels become sheets when their container runs out of room.",
    "responsive sidebar dock mobile sheet panel inspector relay tempo",
  ],
  [
    "code-review",
    "Code review",
    "Files",
    "Select a file to review its changes. Additions, removals and line numbers come from structured rows.",
    "diff changes patch file inspector agent relay",
  ],
  [
    "rich-table",
    "Rich data table",
    "TableProperties",
    "Sort numeric values independently of display formatting. Open a row action to inspect a record.",
    "columns custom render sort paging server remote data table redzone",
  ],
]) {
  items.push({
    id,
    name,
    glyph,
    note,
    tags,
    group: "Compositions",
    reactOnly: true,
    html: "",
    setup: "",
  });
}
items.push({
  id: "stepper",
  name: "Quantity stepper",
  glyph: "ListPlus",
  note: "Clamp quantities to the allowed range and announce changes.",
  tags: "number amount quantity servings guests count",
  group: "Core",
  reactOnly: true,
  html: "",
  setup: "",
});

for (const [id, name, glyph, note, tags] of [
  [
    "motion-list",
    "Motion list",
    "ListOrdered",
    "Move a track to the top or remove it. Undo works even while the row is closing.",
    "animation reorder undo playlist",
  ],
  [
    "shared-layout",
    "Shared layout",
    "Maximize2",
    "Expand the sleeve, then reverse it mid-flight to see the same artwork follow the change.",
    "animation layout hero transition",
  ],
  [
    "bottom-sheet",
    "Bottom sheet",
    "PanelBottom",
    "Pull down on the handle to dismiss. Short pulls settle back into place.",
    "dialog drawer swipe gesture",
  ],
])
  items.push({
    id,
    name,
    glyph,
    note,
    tags,
    group: "Core",
    reactOnly: true,
    html: "",
    setup: "",
  });

for (const [id, name, glyph, note, tags] of [
  [
    "combobox",
    "Searchable combobox",
    "Search",
    "Type to filter, then use the arrows and Enter to select a result.",
    "autocomplete select keyboard",
  ],
  [
    "multi-select",
    "Multiselect",
    "ListChecks",
    "Choose several genres. Backspace removes the last choice when the field is empty.",
    "multi select tags filter chips",
  ],
  [
    "date-picker",
    "Date picker",
    "CalendarDays",
    "Browse months without changing the committed day. Apply confirms your choice.",
    "calendar single day",
  ],
  [
    "date-range",
    "Date range picker",
    "CalendarRange",
    "Choose two days in either order, including across months.",
    "start end interval calendar",
  ],
  [
    "upload-queue",
    "Upload queue",
    "CloudUpload",
    "Local simulation only. Add several files, then cancel or retry. File contents stay on this device.",
    "upload file progress cancel retry",
  ],
  [
    "virtual-grid",
    "Virtualized grid",
    "Table2",
    "Scroll through 10,000 records. The first column stays pinned when space allows.",
    "data table grid sticky pinned virtual scrolling",
  ],
  [
    "streaming-chat",
    "Streaming chat",
    "MessagesSquare",
    "Send a prompt to simulate a reply. Stop preserves partial text. Retry replaces that reply.",
    "agent stream cancel retry assistant",
  ],
  [
    "snap-sheet",
    "Sheet snap points",
    "PanelBottomOpen",
    "Drag to resize or use Expand and Collapse. Flick down from the lowest stop to dismiss.",
    "snap gesture sheet bottom velocity",
  ],
  [
    "page-transition",
    "Page transitions",
    "PanelsTopLeft",
    "Open a track and go back. The route outlet owns motion and focus while the app owns navigation.",
    "route page mobile navigation forward back screen shared",
  ],
])
  items.push({
    id,
    name,
    glyph,
    note,
    tags,
    group: "Compositions",
    reactOnly: true,
    html: "",
    setup: "",
  });

items.find((x) => x.id === "page-transition").navigation = {
  optIn: true,
  wrapper: "PageTransition",
  native: "transitionPage",
  example: "examples/apps/Mealtable.tsx",
  useFor: ["mobile drill-in", "full page change", "return to list"],
  avoidFor: [
    "input",
    "filter",
    "sort",
    "inline disclosure",
    "modal",
    "same-page data refresh",
    "router already animating",
  ],
  props: {
    pageKey: "stable route identity",
    direction: ["forward", "back", "replace"],
    effect: ["slide", "fade", "none"],
    focus: "set false if the router manages focus",
  },
  contract: [
    "Preserve native routing and browser back.",
    "Keep navigation chrome outside the outlet.",
    "Set data-page-focus and tabIndex=-1 on the route heading.",
    "Opt in to native snapshots only for ready DOM commits. Skip shared names that are not unique.",
    "Check rapid reversal, deep links, scroll restoration, no native API, reduced motion and touch.",
  ],
};

for (const [id, name, glyph, note, tags] of [
  [
    "art-direction",
    "Image treatment",
    "Image",
    "The frame samples the artwork locally. A theme accent supplies the glow when pixels are unavailable.",
    "ImageFrame hero edge fade AmbientGlow sampled color vignette",
  ],
  [
    "editorial",
    "Editorial type",
    "Type",
    "Set independent display, reading and data fonts with a project palette.",
    "Display Heading Prose Overline DataText Caption serif mono typography",
  ],
  [
    "ledger",
    "Ledger rows",
    "List",
    "Keep numbers, thumbnails, prose and metadata together as the container narrows.",
    "MediaRow MediaList LedgerRow Metadata hairline collection",
  ],
  [
    "surfaces",
    "Atmosphere and elevation",
    "Layers",
    "Switch depth without changing layout. Use light and rules to separate content.",
    "Elevation Surface Spotlight Vignette Ornament Divider shadow",
  ],
  [
    "palette",
    "Palette recipes",
    "Palette",
    "Choose a seed palette. Text contrast and independent button colors are derived locally.",
    "createPalette contrastRatio theme tokens semantic",
  ],
  [
    "icons",
    "Icon browser",
    "Shapes",
    "Search by Lucide name and choose an icon to see its JSX. Supply custom 24-unit paths with registerIcon.",
    "Icon registerIcon iconNames Lucide SVG glyphs",
  ],
  [
    "radar",
    "Radar chart",
    "Radar",
    "Compare multiple dimensions on the same scale. Switch profiles mid-transition.",
    "RadarChart ProfileChart spider web profile axes scores missing values",
  ],
  [
    "sparkline",
    "Sparkline",
    "Activity",
    "Show the direction of a small series alongside its current reading.",
    "Sparkline trend",
  ],
  [
    "line-chart",
    "Line chart",
    "ChartLine",
    "Follow a continuous series from its first to last value.",
    "LineChart trend",
  ],
  [
    "area-chart",
    "Area chart",
    "ChartArea",
    "Use a soft fill under a time series.",
    "AreaChart graph",
  ],
  [
    "donut",
    "Donut chart",
    "ChartPie",
    "Pair proportions with a labeled legend and an exact total.",
    "DonutChart ring pie",
  ],
  [
    "meter",
    "Measured rules",
    "Ruler",
    "Show a precise reading on a hairline scale.",
    "Meter gauge index values",
  ],
])
  items.push({
    id,
    name,
    glyph,
    note,
    tags,
    group: "Foundations",
    reactOnly: true,
    html: "",
    setup: "",
  });
for (const [id, name, glyph, note, tags] of [
  [
    "scroll-area",
    "Scroll area",
    "ArrowDownUp",
    "Switch list length to see edge cues disappear when everything fits.",
    "ScrollArea overflow viewport",
  ],
  [
    "sticky-header",
    "Sticky header",
    "PanelTop",
    "Keep context visible as rows move under a gradual divider.",
    "StickyHeader pinned blur",
  ],
  [
    "sticky-footer",
    "Sticky footer",
    "PanelBottom",
    "Keep actions within reach on a long list.",
    "StickyFooter toolbar actions",
  ],
  [
    "scroll-fade",
    "Scroll fade",
    "GalleryHorizontal",
    "Swipe the covers or use arrow keys. Compare masking, tint and blur.",
    "ScrollFade horizontal gradient edges",
  ],
  [
    "scroll-shadow",
    "Scroll shadow",
    "Layers",
    "Add depth only where more rows remain.",
    "ScrollShadow elevation",
  ],
  [
    "collapsing-header",
    "Collapsing header",
    "ChevronsUp",
    "Scroll a large title into a compact bar without moving the controls.",
    "CollapsingHeader mobile navigation",
  ],
  [
    "scroll-progress",
    "Scroll progress",
    "Minus",
    "Track position in a long collection.",
    "ScrollProgress reading position",
  ],
])
  items.push({
    id,
    name,
    glyph,
    note,
    tags,
    group: "Core",
    reactOnly: true,
    html: "",
    setup: "",
  });
items.push({
  id: "priority-table",
  name: "Responsive columns",
  glyph: "Columns3",
  group: "Compositions",
  tags: "DataTable priority compact responsive",
  note: "Keep important cells in view. Resize the table to hide lower priority details.",
  reactOnly: true,
  html: "",
  setup: "",
});
for (const [id, name, glyph, note, tags] of [
  [
    "entity",
    "Entity and avatar",
    "Users",
    "Pair a name with artwork or fallback initials, secondary text and a trailing value.",
    "Entity Avatar identity user profile row",
  ],
  [
    "navigation-rail",
    "Navigation rail",
    "PanelLeft",
    "Collapse grouped destinations to icons, or open a sheet in a narrow pane.",
    "NavigationRail Workspace sidebar menu",
  ],
  [
    "search-picker",
    "Search and inspect",
    "Search",
    "Filter results by name or artist. Use arrow keys and Enter to open a detail sheet.",
    "SearchPicker OpenDialog finder keyboard results",
  ],
  [
    "open-dialog",
    "Programmatic dialog",
    "PanelRight",
    "Open a modal or sheet from application state. Close to return focus.",
    "OpenDialog conditional surface",
  ],
  [
    "comparison-bar",
    "Comparison bar",
    "ChartNoAxesColumn",
    "Show the proportion between two amounts. Include the exact values as text.",
    "ComparisonBar split ratio balance",
  ],
  [
    "selection-board",
    "Selection board",
    "Columns3",
    "Compare two work plans. Pick tasks and keep both estimates visible when the panes stack.",
    "SelectionBoard ComparisonBar multi party asset picker totals sticky",
  ],
])
  items.push({
    id,
    name,
    glyph,
    note,
    tags,
    group: "Compositions",
    reactOnly: true,
    html: "",
    setup: "",
  });
for (const [id, name, glyph, note, tags] of [
  [
    "app-viewport",
    "App viewport",
    "Maximize",
    "Reserve dock space, respect safe areas and hide secondary chrome in immersive mode.",
    "AppViewport immersive fullscreen safe area visualViewport",
  ],
  [
    "floating-dock",
    "Floating dock",
    "PanelBottom",
    "Align controls to a safe edge. Choose a reserved row or overlay and expand in place.",
    "FloatingDock floating nav blur keyboard",
  ],
  [
    "adaptive-layout",
    "Adaptive layout",
    "LayoutDashboard",
    "Choose a layout from measured width, height and aspect ratio. First matching rule wins.",
    "AdaptiveLayout available space orientation",
  ],
  [
    "fit-grid",
    "Fit grid",
    "Grid2x2",
    "Keep peers equal with uniform, center short rows with balanced, or allow emphasis with fill and featured.",
    "FitGrid PosterGrid aspect ratio",
  ],
  [
    "artwork-card",
    "Artwork card",
    "Image",
    "Set zoomLabel to make the image itself interactive. Tap or click to zoom, scroll to pan and press Escape to reset. Use onOpen for navigation.",
    "ArtworkCard poster image skeleton fallback caption zoom inspect pan",
  ],
  [
    "expandable-composer",
    "Expandable composer",
    "MessageSquare",
    "Open on demand. Escape keeps the draft. A host adapter controls listening and submission.",
    "Composer expandable floating mood voice",
  ],
  [
    "async-search-picker",
    "Async search picker",
    "Search",
    "Debounce requests, cancel stale searches and retry failures. Try “night” or “error” in the simulated catalog.",
    "AsyncSearchPicker remote async thumbnails results",
  ],
])
  items.push({
    id,
    name,
    glyph,
    note,
    tags,
    group: "Compositions",
    reactOnly: true,
    html: "",
    setup: "",
  });

for (const {id,name,glyph,tags,note,examples} of structures)
  items.push({id,name,glyph,tags,note,examples,group:"Compositions",reactOnly:true,html:"",setup:""});
