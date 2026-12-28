const pane = (id, mode) => `<div data-ply-shell style="height:180px">
<div class="ply-workspace-main"><button class="ply-btn" data-pane-toggle aria-controls="${id}">Notes</button><p>Autumn release</p></div>
<dialog data-ply-detail data-collapsible data-collapse-at="460" data-compact="${mode}" data-side="end" data-panel="end" id="${id}" aria-label="Notes" style="--ply-detail-width:210px">
<div class="ply-dialog-head"><h2>Notes</h2><button class="ply-btn" data-pane-close aria-label="Close">×</button></div>
<div class="ply-dialog-body"><div class="ply-workspace-inner"><label>Private notes<textarea class="ply-input" rows="3"></textarea></label></div></div>
</dialog></div>`;
const outline =
  'style={{height:180,border:"1px solid var(--ply-line)",borderRadius:10}}';
const choice = "const [selected,select]=useState(false)";
const activate =
  'root.querySelector("button").onclick = e => {const button=e.currentTarget;button.setAttribute("aria-pressed",String(button.getAttribute("aria-pressed")!=="true"))}';
import {collectionRecipes} from "./collections.mjs";
import {interactions} from "./interactions.mjs";
export const structures = [
 ...interactions,
 ...collectionRecipes,
  {
    id: "app-shell",
    examples: ["harness", "gridiron", "calendar", "mealtable"],
    name: "App shell",
    glyph: "PanelLeft",
    tags: "AppShell workspace navigation inspector panels",
    note: "Collapse navigation and detail independently. Keep the current document and its draft in the shell.",
    react: [
      'const [page,set]=useState("Inbox")',
      `<UI.AppShell ${outline} navigation={{title:"Folders",width:150,collapseAt:435,trigger:<UI.Icon name="PanelLeft"/>,content:({close})=><UI.NavigationRail label="Mailbox" groups={[{label:"Folders",items:[{id:"Inbox",label:"Inbox",icon:<UI.Icon name="Mail"/>},{id:"Archive",label:"Archive",icon:<UI.Icon name="Archive"/>}]}]} current={page} onSelect={x=>{set(x);close()}}/>}} detail={{title:"Notes",trigger:<UI.Icon name="PanelRight"/>,width:184,collapseAt:565,content:<label style={{display:"grid",gap:10}}><strong>Notes</strong><textarea rows={4} style={{height:"auto",padding:8,resize:"vertical"}} className="ply-input" placeholder="Draft a reply…"/></label>}}>{({navigationToggle,detailToggle})=><div style={{padding:14,display:"grid",gap:14}}><UI.ActionBar label="Panels">{navigationToggle}<strong style={{flex:1}}>{page}</strong>{detailToggle}</UI.ActionBar><UI.Divider/><UI.Entity leading={<UI.Avatar name={page==="Inbox"?"Eli Kim":"Jean Lo"}/>} name={page==="Inbox"?"Eli Kim":"Jean Lo"} detail={page==="Inbox"?"Autumn release":"Launch schedule"}/></div>}</UI.AppShell>`,
    ],
    html: pane("shell-notes", "sheet").replace(
      '<div class="ply-workspace-main">',
      `<dialog data-ply-detail data-panel="start" data-side="end" data-collapse-at="420" id="shell-folders" aria-label="Folders" style="--ply-detail-width:115px">
      <div class="ply-dialog-head"><h2>Folders</h2><button data-pane-close class="ply-btn" aria-label="Close">×</button></div>
      <div class="ply-dialog-body"><nav data-ply-rail aria-label="Folders"><button class="ply-btn" data-pane-close data-destination="Inbox" aria-current="page">Inbox</button><button class="ply-btn" data-pane-close data-destination="Archive">Archive</button></nav></div>
      </dialog><div class="ply-workspace-main"><button class="ply-btn" data-pane-toggle aria-controls="shell-folders">Folders</button>`,
    ),
    setup:
      'root.addEventListener("ply:navigate",e=>root.querySelector(".ply-workspace-main p").textContent=e.detail)',
  },
  {
    id: "adaptive-toolbar",
    examples: ["gridiron", "calendar", "mealtable"],
    name: "Adaptive toolbar",
    glyph: "Ellipsis",
    tags: "AdaptiveToolbar overflow actions priority more",
    note: "Lower priority actions move into More as space tightens. Try the width slider, arrow keys and Escape.",
    react: [
      'const [width,set]=useState(210), [action,run]=useState("Choose an action")',
      `<><UI.Slider label="Toolbar width" min={85} max={400} value={width} onChange={set}/><UI.AdaptiveToolbar label="Document actions" style={{width}}>{["Save","Share","Duplicate","Archive"].map((x,i)=><UI.Button key={x} data-priority={4-i} kind={i===0?"solid":undefined} onClick={()=>run(x)}>{x}</UI.Button>)}</UI.AdaptiveToolbar><output>{action}</output></>`,
    ],
    html:
      '<div data-ply-toolbar role="group" aria-label="Document actions" style="width:210px">' +
      ["Save", "Share", "Duplicate", "Archive"]
        .map(
          (x, i) =>
            '<button class="ply-btn" data-priority="' +
            (4 - i) +
            '">' +
            x +
            "</button>",
        )
        .join("") +
      "</div><output>Choose an action</output>",
    setup:
      'root.querySelectorAll("[data-priority]").forEach(b=>b.onclick=()=>root.querySelector("output").textContent=b.textContent)',
  },
  {
    id: "detail-pane",
    examples: ["harness"],
    name: "Detail pane",
    glyph: "PanelRight",
    tags: "DetailPane inspector sheet responsive mobile page",
    note: "Keep one editor mounted across inline and full-page layouts. Enter notes and resize the preview.",
    react: [
      "const id=useId()",
      `<div className="ply-workspace" ${outline}><div className="ply-workspace-main" style={{padding:16,display:"grid",alignContent:"start",gap:12}}><UI.ActionBar label="Document"><strong style={{flex:1}}>Autumn release</strong><UI.Button data-pane-toggle="" aria-controls={id}><UI.Icon name="PanelRight"/> Notes</UI.Button></UI.ActionBar><UI.Divider/><UI.Entity name="Final artwork" detail="Review by Friday" leading={<UI.Icon name="Image"/>}/></div><UI.DetailPane id={id} title="Notes" width={210} compact="page" collapseAt={460}><label style={{display:"grid",gap:10}}>Private notes<textarea style={{height:"auto",padding:8}} rows={4} className="ply-input" placeholder="Add a note…"/></label></UI.DetailPane></div>`,
    ],
    html: pane("preview-notes", "page"),
  },
  {
    id: "surface-stack",
    examples: ["cinema", "gridiron"],
    name: "Surface stack",
    glyph: "Layers",
    tags: "SurfaceStack useSurfaceStack nested dialogs history back focus",
    note: "Go from a list to detail and back. Retain the query above the active surface.",
    react: [
      'const stack=UI.useSurfaceStack<string>(),[query,set]=useState("")',
      `<><UI.Button onClick={()=>stack.push("Library")}>Browse library</UI.Button><UI.SurfaceStack stack={stack} title={stack.current??"Library"}>{stack.depth===1?<><input className="ply-input" aria-label="Find a record" value={query} onChange={e=>set(e.target.value)}/>{["Dawn","Midnight"].filter(x=>x.toLowerCase().includes(query.toLowerCase())).map(x=><UI.Button key={x} onClick={()=>stack.push(x)}>{x}</UI.Button>)}</>:<p>Selected record · {stack.current}</p>}</UI.SurfaceStack></>`,
    ],
    html:
      '<div data-ply-stack><button class="ply-btn" data-push="list">Browse library</button>' +
      ["list", "record"]
        .map(
          (id, i) =>
            '<dialog data-surface="' +
            id +
            '" class="ply-dialog ply-surface" aria-label="' +
            (i ? "Dawn" : "Library") +
            '"><div class="ply-dialog-head"><h2>' +
            (i ? "Dawn" : "Library") +
            '</h2><button class="ply-btn" data-back aria-label="Close">×</button></div><div class="ply-dialog-body">' +
            (i
              ? '<button class="ply-btn" data-back>Back to library</button>'
              : '<input class="ply-input" aria-label="Notes"><button class="ply-btn" data-push="record">Dawn</button>') +
            "</div></dialog>",
        )
        .join("") +
      "</div>",
  },
  {
    id: "dock-group",
    examples: ["cinema", "music"],
    name: "Dock group",
    glyph: "PanelsTopLeft",
    tags: "DockGroup FloatingDock contextual coordination expansion",
    note: "Reserve one row for multiple docks. Hide secondary controls while an editor expands.",
    react: [
      'const [open,expand]=useState(false),[note,set]=useState("Studio mix")',
      `<UI.AppViewport embedded style={{height:160}}><output style={{margin:"auto"}}>{note}</output><UI.DockGroup label="Mix tools"><UI.FloatingDock data-secondary=""><UI.Button onClick={()=>set("Studio mix")}>Reset</UI.Button></UI.FloatingDock><UI.FloatingDock expanded={open}><UI.Composer expandable label="Add note" onExpandedChange={expand} onSend={set}/></UI.FloatingDock></UI.DockGroup></UI.AppViewport>`,
    ],
    html: '<div data-ply-viewport data-embedded="true" style="height:160px"><output>Studio mix</output><div data-ply-dock-group role="group" aria-label="Mix tools"><div data-ply-dock data-secondary><button class="ply-btn">Reset</button></div><div data-ply-dock><div data-ply-composer><button data-open class="ply-btn">Add note</button><form hidden><button data-close type="button" class="ply-btn">Close</button><textarea aria-label="Note" rows="1"></textarea><button class="ply-btn" type="submit">Send</button></form></div></div></div></div>',
    setup:
      'root.querySelector("[data-secondary] button").onclick=()=>root.querySelector("output").value="Studio mix";root.addEventListener("ply:send",e=>root.querySelector("output").value=e.detail)',
  },
  {
    id: "action-bar",
    examples: [
      "harness",
      "gridiron",
      "cellar",
      "resort",
      "mealtable",
      "music",
      "football",
    ],
    name: "Action bar",
    glyph: "PanelBottom",
    tags: "ActionBar bulk contextual selection sticky footer",
    note: "Keep related actions together. Use sticky inside a scrolling surface when the controls must stay reachable.",
    react: [
      choice,
      `<UI.ActionBar label="Selection"><UI.Button aria-pressed={selected} onClick={()=>select(!selected)}>{selected?"Clear":"Select all"}</UI.Button><UI.Button disabled={!selected} kind="solid" onClick={()=>select(false)}>Archive</UI.Button></UI.ActionBar>`,
    ],
    html: '<div data-ply-actions role="group" aria-label="Selection"><button class="ply-btn" aria-pressed="false">Select all</button><button class="ply-btn" disabled>Archive</button></div>',
    setup:
      'const [pick,archive]=root.querySelectorAll("button");pick.onclick=()=>{archive.disabled=!archive.disabled;pick.setAttribute("aria-pressed",String(!archive.disabled));pick.textContent=archive.disabled?"Select all":"Clear"};archive.onclick=()=>pick.click()',
  },
  {
    id: "overlay-action",
    examples: ["resort", "cinema", "mealtable"],
    name: "Overlay action",
    glyph: "Bookmark",
    tags: "OverlayAction image artwork contrast bookmark save",
    note: "Place a labeled action over changing artwork. Check the pressed state and focus ring.",
    react: [
      choice,
      `<div style={{position:"relative"}}><UI.ImageFrame ratio="3/1" src="./night.svg" alt="Night sky"/><UI.OverlayAction style={{position:"absolute",top:10,right:10}} aria-pressed={selected} aria-label="Save artwork" onClick={()=>select(!selected)}><UI.Icon name="Bookmark"/></UI.OverlayAction></div>`,
    ],
    html: '<div style="position:relative"><img style="display:block;width:100%" alt="Night sky" src="./night.svg"><button data-ply-overlay style="position:absolute;top:10px;right:10px" aria-label="Save artwork" aria-pressed="false">Save</button></div>',
    setup: activate,
  },
  {
    id: "context-pill",
    examples: ["cinema", "calendar", "mealtable"],
    name: "Context pill",
    glyph: "Tag",
    tags: "ContextPill dismiss clear search filter",
    note: "Show active context and give it an explicit dismissal action. Return focus to the surviving control.",
    react: [
      "const [filtered,set]=useState(true)",
      `<UI.ActionBar label="Filters"><UI.Button onClick={()=>set(true)}>Filter</UI.Button>{filtered&&<UI.ContextPill aria-label="Clear Ambient genre" onDismiss={()=>set(false)}>Ambient</UI.ContextPill>}</UI.ActionBar>`,
    ],
    html: '<div data-ply-actions role="group" aria-label="Filters"><button class="ply-btn">Filter</button><button data-ply-context-pill="genre" aria-label="Clear Ambient genre"><span>Ambient</span> ×</button></div>',
    setup:
      'const [filter,pill]=root.querySelectorAll("button");root.addEventListener("ply:dismiss",()=>{pill.hidden=true;filter.focus()});filter.onclick=()=>{pill.hidden=false}',
  },
];
