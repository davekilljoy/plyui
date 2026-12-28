// Every recipe runs in the catalog and as standalone HTML with Ply.mount.
const recipes = [];
function add(
  id,
  name,
  glyph,
  tags,
  examples,
  note,
  state,
  view,
  html,
  setup = "",
) {
  recipes.push({
    id,
    name,
    glyph,
    tags,
    examples: examples.split(" "),
    note,
    react: [state, view],
    html,
    setup,
  });
}
add(
  "collection-view",
  "Collection view",
  "ListFilter",
  "CollectionView useCollection collectionRows collectionPhase search empty no matches",
  "mealtable gridiron cinema music resort cellar",
  "Distinguish an empty source from a filter with zero matches. Keep existing rows visible during refresh.",
  'const rows=UI.useCollection(["Cedar","Pine","Oak"],{initialQuery:"Maple"})',
  `<><input className="ply-input" type="search" aria-label="Find a tree" value={rows.query} onChange={e=>rows.setQuery(e.target.value)}/><UI.CollectionView count={rows.count} total={rows.total} filtered={rows.filtered} onReset={rows.clearQuery}>{rows.items.join(" · ")}</UI.CollectionView></>`,
  `<input type="search" class="ply-input" aria-label="Find a tree" value="Maple"><div data-ply-collection data-total="3"><p data-state="ready"></p><p data-state="filtered" role="status">No matching items <button class="ply-btn" data-reset-filters>Clear filters</button></p><p data-state="empty">No trees yet</p></div>`,
  `const input=root.querySelector("input"),list=root.querySelector("[data-ply-collection]");
 function show(){const result=ui.collectionRows(["Cedar","Pine","Oak"],{query:input.value});list.dataset.count=result.count;list.dataset.filtered=result.filtered;list.firstElementChild.textContent=result.items.join(" · ")}
 input.oninput=show;list.addEventListener("ply:reset-filters",()=>{input.value="";show();input.focus()});show()`,
);
add(
  "filter-bar",
  "Filter bar",
  "SlidersHorizontal",
  "FilterBar query facetCounts facet controls sheet responsive secondary collapseAt",
  "mealtable football cinema",
  "Keep the primary content visible. Below collapseAt the same secondary controls open in a sheet with their values intact. Use facetCounts on searched rows to preview each choice with the other filters held fixed.",
  "const [saved,set]=useState(false)",
  `<UI.FilterBar label="Library filters" collapseAt={480} secondary={<UI.Button aria-pressed={saved} onClick={()=>set(!saved)}>Saved only</UI.Button>}><output>{saved?"3 albums":"12 albums"}</output></UI.FilterBar>`,
  `<div data-ply-filter-bar data-collapse-at="480" role="group" aria-label="Library filters"><output>12 albums</output><button class="ply-btn" data-filter-trigger aria-controls="album-filters" hidden>Library filters</button><dialog data-filter-panel data-side="bottom" id="album-filters" aria-label="Library filters"><div class="ply-dialog-head"><h2>Library filters</h2></div><div class="ply-dialog-body" tabindex="-1"><button class="ply-btn" aria-pressed="false">Saved only</button></div><div class="ply-dialog-foot"><button class="ply-btn" data-pane-close>Done</button></div></dialog></div>`,
  `const rows=Array.from({length:12},(_,i)=>({saved:i<3?"yes":"no"}));
const counts=ui.facetCounts(rows,{saved:["yes"]},{},(row,k,v)=>row[k]===v);
const button=root.querySelector("[aria-pressed]");
button.textContent="Saved only ("+counts.saved.yes+")";
button.onclick=()=>{const on=button.getAttribute("aria-pressed")!=="true";button.setAttribute("aria-pressed",String(on));root.querySelector("output").value=(on?counts.saved.yes:rows.length)+" albums"}`,
);
add(
  "sort-menu",
  "Sort menu",
  "ArrowDownUp",
  "SortMenu order compare",
  "cinema mealtable",
  "Use the native picker for a compact sort. Keep the source in its original order.",
  'const [key,set]=useState("library");const rows=UI.useCollection(["River","Dawn","Amber"],{compare:key==="title"?(a,b)=>a.localeCompare(b):undefined})',
  `<UI.FilterBar><UI.SortMenu value={key} options={[{value:"library",label:"Library order"},{value:"title",label:"Title A–Z"}]} onChange={set}/><output>{rows.items.join(" · ")}</output></UI.FilterBar>`,
  `<div data-ply-filter-bar><select class="ply-input" data-ply-sort aria-label="Sort by"><option value="library">Library order</option><option value="title">Title A–Z</option></select><output>River · Dawn · Amber</output></div>`,
  'root.addEventListener("ply:sort",e=>{const rows=ui.collectionRows(["River","Dawn","Amber"],{compare:e.detail==="title"?(a,b)=>a.localeCompare(b):undefined});root.querySelector("output").value=rows.items.join(" · ")})',
);
add(
  "active-filters",
  "Active filters",
  "Tags",
  "ActiveFilters ContextPill clear remove facet",
  "mealtable gridiron",
  "Show each applied restriction and offer a way back to the full list.",
  'const defaults=["Acoustic","Live"];const [active,set]=useState(defaults)',
  `<><UI.ActiveFilters filters={active.map(id=>({id,label:id,remove:()=>set(active.filter(x=>x!==id))}))} clear={()=>set([])}/><UI.Button onClick={()=>set(defaults)}>Restore filters</UI.Button></>`,
  `<div data-ply-active-filters><button class="ply-btn" data-remove-filter="Acoustic" aria-label="Remove Acoustic">Acoustic ×</button><button class="ply-btn" data-remove-filter="Live" aria-label="Remove Live">Live ×</button></div><button class="ply-btn" data-restore>Restore filters</button>`,
  `const buttons=[...root.querySelectorAll("[data-remove-filter]")],reset=root.querySelector("[data-restore]");root.addEventListener("ply:remove-filter",e=>{buttons.find(b=>b.dataset.removeFilter===e.detail).hidden=true;if(buttons.every(b=>b.hidden))reset.focus()});reset.onclick=()=>buttons.forEach(b=>b.hidden=false)`,
);
add(
  "selection-toolbar",
  "Selection toolbar",
  "ListChecks",
  "SelectionToolbar useSelection selectionState bulk visible page hidden",
  "mealtable gridiron",
  "Scope bulk edits to visible eligible keys. Count hidden selections separately and make clearing all explicit.",
  "const selection=UI.useSelection([1,2],{initial:[1,3]})",
  `<><UI.Button onClick={()=>selection.setVisible(!selection.all)}>{selection.all?"Unselect page":"Select page"}</UI.Button><UI.SelectionToolbar count={selection.count} visibleCount={selection.visible.length} clear={selection.clear}/></>`,
  `<button class="ply-btn">Select page</button><div data-ply-selection role="group" aria-label="Selection"><span data-count-label role="status"></span><button class="ply-btn" data-clear-selection>Clear selection</button></div>`,
  `const bar=root.querySelector("[data-ply-selection]"),button=root.querySelector("button");let state;function show(keys){state=ui.selectionState(keys,[1,2]);bar.dataset.selected=state.count;bar.dataset.visible=state.visible.length;button.textContent=state.all?"Unselect page":"Select page"}button.onclick=()=>show(state.setVisible(!state.all));bar.addEventListener("ply:clear-selection",()=>{show([]);button.focus()});show([1,3])`,
);
add(
  "grouped-list",
  "Grouped list",
  "List",
  "GroupedList groupRows sections history",
  "harness gridiron",
  "Keep the first occurrence order of groups and use stable IDs within each group.",
  'const rows=[{id:1,day:"Today",title:"Mix review"},{id:2,day:"Yesterday",title:"Field recordings"}]',
  `<UI.GroupedList label="Activity" items={rows} itemKey={r=>r.id} groupBy={r=>r.day} renderItem={r=>r.title}/>`,
  `<div data-ply-grouped role="group" aria-label="Activity"></div>`,
  `const rows=[{day:"Today",title:"Mix review"},{day:"Yesterday",title:"Field recordings"}];for(const group of ui.groupRows(rows,r=>r.day)){const section=document.createElement("div"),title=document.createElement("div"),list=document.createElement("ul");title.className="ply-group-title";title.textContent=group.id;for(const row of group.rows){const li=document.createElement("li");li.textContent=row.title;list.append(li)}section.append(title,list);root.firstElementChild.append(section)}`,
);
add(
  "responsive-shelf",
  "Responsive shelf",
  "LayoutGrid",
  "ResponsiveShelf sparse center rail grid snap",
  "cinema mealtable resort",
  "Use a wrapping grid for a collection or a keyboard-scrollable rail for a preview. Center sparse artwork when scale matters.",
  "const [rail,set]=useState(false)",
  `<><UI.Button aria-pressed={rail} onClick={()=>set(!rail)}>Horizontal rail</UI.Button><UI.ResponsiveShelf mode={rail?"rail":"grid"} label="Albums" sparse="center" minTileWidth={116}>{["cover","dawn"].map(name=><img key={name} alt={name+" album"} style={{maxWidth:"100%",borderRadius:10}} src={name==="cover"?"./cover.svg":"./dawn.svg"}/>)}</UI.ResponsiveShelf></>`,
  `<button class="ply-btn" aria-pressed="false">Horizontal rail</button><div data-ply-shelf role="region" aria-label="Albums" data-sparse="center" style="--ply-shelf-min:116px"><img src="./cover.svg" style="max-width:100%" alt="Cover album"><img src="./dawn.svg" style="max-width:100%" alt="Dawn album"></div>`,
  'root.querySelector("button").onclick=e=>{const b=e.currentTarget,on=b.getAttribute("aria-pressed")!=="true";b.setAttribute("aria-pressed",String(on));root.querySelector("[data-ply-shelf]").dataset.mode=on?"rail":"grid"}',
);
add(
  "async-boundary",
  "Async boundary",
  "RefreshCw",
  "AsyncBoundary retry retain stale refresh loading error",
  "music",
  "Keep useful content visible when a refresh fails. Surface a retry without resetting the whole view.",
  "const [failed,set]=useState(true)",
  `<UI.AsyncBoundary retain error={failed&&"Could not sync."} retry={()=>set(false)}><UI.Button onClick={()=>set(true)}>Refresh library</UI.Button><output>{failed?"Last sync yesterday":"Up to date"}</output></UI.AsyncBoundary>`,
  `<div data-ply-async-boundary data-retain data-error><div data-state="ready"><button class="ply-btn">Refresh library</button> <output>Last sync yesterday</output></div><div role="status" data-state="loading">Loading…</div><div role="alert" data-state="error">Could not sync. <button class="ply-btn" data-retry>Retry</button></div></div>`,
  'const box=root.firstElementChild;function show(error){box.dataset.error=String(error);box.querySelector("output").value=error?"Last sync yesterday":"Up to date"}box.addEventListener("ply:retry",()=>show(false));box.querySelector("button").onclick=()=>show(true)',
);
add(
  "undo-action",
  "Undo action",
  "Undo2",
  "UndoAction useUndo createUndo recovery dismiss",
  "calendar mealtable resort cellar",
  "Offer a reversible change with no countdown. Reverse only the affected item and dismiss obsolete offers.",
  "const history=UI.useUndo();const [shown,set]=useState(true)",
  `<><UI.Button disabled={!shown} onClick={()=>{set(false);history.offer("Note archived",()=>set(true))}}>Archive note</UI.Button><UI.UndoAction history={history}/></>`,
  '<button class="ply-btn">Archive note</button><div data-history></div>',
  'const history=ui.createUndo(),button=root.querySelector("button");const disposeUndo=ui.UndoAction(root.querySelector("[data-history]"),history);button.onclick=()=>{button.disabled=true;history.offer("Note archived",()=>button.disabled=false)}',
);
add(
  "focus-restore",
  "Focus restore",
  "Focus",
  "useFocusRestore FocusRestore createFocusRestore scroll back",
  "mealtable",
  "Capture the opener and scroll owner before leaving. Restore after the list commits, matching a replaced opener by data-ply-key.",
  "const back=UI.useFocusRestore();const [detail,set]=useState(false)",
  `<>{detail?<UI.Button key="back" autoFocus onClick={e=>{const owner=e.currentTarget.parentElement;set(false);requestAnimationFrame(()=>back.restore(owner??document))}}>Back to tracks</UI.Button>:<UI.Button key="track" data-ply-key="studio-track-42" onClick={e=>{back.capture(e.currentTarget);set(true)}}>Open track</UI.Button>}</>`,
  '<button class="ply-btn" data-ply-key="studio-track-42">Open track</button><button class="ply-btn" hidden>Back to tracks</button>',
  'const back=ui.createFocusRestore(),[open,close]=root.querySelectorAll("button");open.onclick=()=>{back.capture(open);open.hidden=true;close.hidden=false;close.focus()};close.onclick=()=>{close.hidden=true;open.hidden=false;back.restore(root)}',
);
add(
  "view-state",
  "View state",
  "Settings2",
  "useViewState viewStore useDraft preferences session storage reset local",
  "football mealtable",
  "Remember a validated preference per view. Omit storage for private, in-memory state. Reset clears the saved value.",
  'const [compact,set,reset]=UI.useViewState("density",false,{namespace:"studio.library",storage:"session",validate:(v):v is boolean=>typeof v==="boolean"})',
  `<UI.FilterBar label="Display"><UI.Button aria-pressed={compact} onClick={()=>set(!compact)}>Compact view</UI.Button><UI.Button onClick={reset}>Reset preference</UI.Button></UI.FilterBar>`,
  '<div data-ply-filter-bar><button class="ply-btn" aria-pressed="false">Compact view</button><button class="ply-btn">Reset preference</button></div>',
  'const store=ui.viewStore("density",{namespace:"studio.library",storage:"session",validate:v=>typeof v==="boolean"});const [toggle,reset]=root.querySelectorAll("button");function show(value){toggle.setAttribute("aria-pressed",String(value))}show(store.read(false));toggle.onclick=()=>{const next=toggle.getAttribute("aria-pressed")!=="true";show(next);store.write(next)};reset.onclick=()=>{store.clear();show(false)}',
);
export const collectionRecipes = recipes;
