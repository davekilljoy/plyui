export const interactions = [];
function add(id, name, glyph, tags, apps, note, state, view, html, setup = "") {
  interactions.push({
    id,
    name,
    glyph,
    tags,
    examples: apps.split(" "),
    note,
    react: [state, view],
    html,
    setup,
  });
}
const button = (text, attrs = "") =>
  '<button type="button" class="ply-btn" ' + attrs + ">" + text + "</button>";
const template = (trigger, title, content) =>
  button(trigger) +
  '<template><dialog class="ply-dialog" aria-label="' +
  title +
  '"><div class="ply-dialog-head"><h2>' +
  title +
  "</h2>" +
  button("×", 'data-close aria-label="Close"') +
  '</div><div class="ply-dialog-body">' +
  content +
  "</div></dialog></template>";
const field =
  '<label class="ply-field">Title<input class="ply-input" name="title" required value="Morning mix"></label>';
const save =
  '<div class="ply-save-bar">' +
  button("Cancel", "data-close") +
  '<button type="submit" class="ply-btn" data-kind="accent">Save</button></div>';
add(
  "record-dialog",
  "Record dialog",
  "PanelRight",
  "RecordDialog lazy detail modal sheet",
  "calendar resort football",
  "Keep details unmounted until opened. Use a function child for expensive content and a fallback if the trigger can disappear.",
  "",
  '<UI.RecordDialog trigger="Open recording" title="Forest · Take 3" sheet>{()=> <p>24 seconds · Stereo</p>}</UI.RecordDialog>',
  template("Open recording", "Forest · Take 3", "<p>24 seconds · Stereo</p>"),
  'const dispose=ui.RecordDialog(root.querySelector("button"),root.querySelector("template"))',
);
add(
  "form-dialog",
  "Form dialog",
  "Pencil",
  "FormDialog useFormState submit reset validate cancel",
  "calendar mealtable",
  "Open a fresh form each time. Return a field and message to keep it open. Pass the signal to any asynchronous save.",
  'const [title,set]=useState("Morning mix")',
  '<><output>{title}</output><UI.FormDialog trigger="Edit title" title="Edit title" onSave={data=>{const text=String(data.get("title")).trim();if(!text)return {field:"title",message:"Enter a title."};set(text)}}><UI.Field name="title" label="Title" required defaultValue={title}/></UI.FormDialog></>',
  "<output>Morning mix</output>" +
    template(
      "Edit title",
      "Edit title",
      '<form class="ply-edit-form">' +
        field +
        '<p role="alert"></p>' +
        save +
        "</form>",
    ),
  'const template=root.querySelector("template"),out=root.querySelector("output");const dispose=ui.FormDialog(root.querySelector("button"),template,data=>{const text=data.get("title").trim();if(!text)return {field:"title",message:"Enter a title."};out.value=text;template.content.querySelector("input").defaultValue=text})',
);
add(
  "field-group",
  "Field group",
  "List",
  "FieldGroup native legend responsive fields",
  "mealtable calendar",
  "Name related fields once. A pair of inputs stacks when its container becomes narrow.",
  "",
  '<UI.FieldGroup legend="Recording" columns={2}><UI.Field label="Title" name="title" defaultValue="Morning mix"/><UI.Field label="Artist" name="artist" defaultValue="Mira"/></UI.FieldGroup>',
  '<fieldset class="ply-fields"><legend>Recording</legend><div data-columns="2">' +
    field +
    '<label class="ply-field">Artist<input class="ply-input" value="Mira" name="artist"></label></div></fieldset>',
);
add(
  "confirm-action",
  "Confirm action",
  "Trash2",
  "ConfirmAction consequential reset destructive approval",
  "gridiron",
  "Describe the consequence and name the action. Prefer undo when the change is reversible.",
  "const [count,set]=useState(3)",
  '<><output>{count} picks</output>{count?<UI.ConfirmAction trigger="Reset board" title="Reset board?" confirmLabel="Clear picks" onConfirm={()=>set(0)}>Clear all three picks?</UI.ConfirmAction>:<UI.Button onClick={()=>set(3)}>Start again</UI.Button>}</>',
  "<output>3 picks</output>" +
    template(
      "Reset board",
      "Reset board?",
      "<form><p>Clear all three picks?</p>" +
        save.replace(">Save<", ">Clear picks<") +
        "</form>",
    ) +
    button("Start again", "hidden data-start"),
  'const reset=root.querySelector("button"),start=root.querySelector("[data-start]");function show(count){root.querySelector("output").value=count+" picks";start.hidden=!!count;reset.hidden=!count}const dispose=ui.FormDialog(reset,root.querySelector("template"),()=>{show(0);requestAnimationFrame(()=>start.focus())});start.onclick=()=>{show(3);reset.focus()}',
);
add(
  "save-bar",
  "Save bar",
  "Check",
  "SaveBar useFormState bindForm pending dirty save cancel",
  "mealtable calendar cellar",
  "Track unsaved edits on a native form. Preserve values on failure. Use explicit reset to discard edits.",
  'const [title,set]=useState("Morning mix");const form=UI.useFormState(data=>set(String(data.get("title"))))',
  '<form ref={form.ref} className="ply-edit-form"><UI.Field label="Title" required name="title" defaultValue={title}/><UI.SaveBar dirty={form.dirty} pending={form.pending} onCancel={form.reset}/><output>Saved · {title}</output></form>',
  '<form class="ply-edit-form">' +
    field +
    save +
    "<output>Saved · Morning mix</output></form>",
  'const form=root.querySelector("form"),save=form.querySelector("[type=submit]");save.disabled=true;const editor=ui.bindForm(form,data=>{form.elements.namedItem("title").defaultValue=data.get("title");form.querySelector("output").value="Saved · "+data.get("title")},state=>save.disabled=!state.dirty||state.pending);form.querySelector("[data-close]").onclick=editor.reset',
);
const arrows =
  button("Previous", 'data-delta="-1"') +
  "<output></output>" +
  button("Next", 'data-delta="1"');
const pager =
  '<div class="ply-pager" data-count="4" role="group" aria-label="Pages">' +
  arrows +
  "</div>";
add(
  "pager",
  "Pager",
  "ChevronRight",
  "Pager pagerState sequence arrows loop bounded",
  "calendar resort football mealtable music",
  "Set count and a zero-based index. Choose loop for a sequence without endpoints.",
  "const [index,set]=useState(0)",
  '<UI.Pager label="Pages" count={4} index={index} onChange={set}/>',
  pager,
  'const dispose=ui.Pager(root.querySelector(".ply-pager"))',
);
add(
  "swipe-navigation",
  "Swipe navigation",
  "ArrowRight",
  "useSwipeNavigation swipeNavigation touch gestures horizontal",
  "mealtable resort music",
  "Swipe across the preview or use the buttons. Leave vertical scrolling and interactive children alone.",
  "const [index,set]=useState(0);const ref=UI.useSwipeNavigation(delta=>set(i=>UI.pagerState(i,4,true).next(delta)))",
  '<div ref={ref} style={{paddingBlock:18}}><p>Take {index+1}</p><UI.Pager index={index} count={4} onChange={set} loop label="Takes"/></div>',
  '<div style="padding-block:18px">' +
    pager.replace("data-count", "data-loop data-count") +
    "</div>",
  'const box=root.querySelector("div"),bar=box.querySelector(".ply-pager");const dispose=ui.Pager(bar),stop=ui.swipeNavigation(box,d=>{bar.dataset.index=ui.pagerState(Number(bar.dataset.index)||0,4,true).next(d)})',
);
add(
  "shortcuts",
  "Scoped shortcuts",
  "Keyboard",
  "useShortcuts shortcuts keyboard command keys focus",
  "gridiron mealtable",
  "Focus this group and press ArrowLeft or ArrowRight. Keep native editing and modal shortcuts local.",
  "const [index,set]=useState(0);const scope=useRef<HTMLDivElement>(null);UI.useShortcuts({ArrowLeft:()=>set(i=>UI.pagerState(i,4).next(-1)),ArrowRight:()=>set(i=>UI.pagerState(i,4).next(1))},scope)",
  '<div ref={scope}><UI.Pager label="Scenes" index={index} count={4} onChange={set}/></div>',
  pager,
  'const bar=root.querySelector(".ply-pager"),[prev,next]=bar.querySelectorAll("button");const dispose=ui.Pager(bar),stop=ui.shortcuts(bar,{ArrowLeft:()=>prev.click(),ArrowRight:()=>next.click()})',
);
add(
  "toggle-action",
  "Toggle action",
  "Bookmark",
  "ToggleAction bookmark favorite watch pressed",
  "cinema gridiron mealtable music",
  "Keep the action independent of the card. Express the current state with aria-pressed and a visible change.",
  "const [saved,set]=useState(false)",
  '<UI.ToggleAction aria-label="Bookmark" pressed={saved} onChange={set}><UI.Icon name="Bookmark" /></UI.ToggleAction>',
  button("Bookmark", 'data-ply-toggle aria-pressed="false"'),
  'const dispose=ui.ToggleAction(root.querySelector("button"))',
);
add(
  "collection-focus",
  "Collection focus",
  "Focus",
  "useCollectionFocus collectionFocus neighbor keyboard recover",
  "cinema gridiron mealtable",
  "After removing a focused item, prefer its next sibling, then the previous one, then an explicit fallback.",
  'const [items,set]=useState(["Oak","Elm","Pine"]);const capture=UI.useCollectionFocus("[data-tree]")',
  '<UI.ActionBar label="Trees">{items.map(item=><UI.Button data-tree="" key={item} onClick={e=>{const after=capture(e.currentTarget);set(items.filter(x=>x!==item));after()}}>Remove {item}</UI.Button>)}<UI.Button data-tree="" onClick={()=>set(["Oak","Elm","Pine"])}>Reset</UI.Button></UI.ActionBar>',
  '<div class="ply-filter-bar">' +
    ["Oak", "Elm", "Pine"]
      .map((x) => button("Remove " + x, "data-tree"))
      .join("") +
    button("Reset", "data-restore") +
    "</div>",
  'const reset=root.querySelector("[data-restore]"),trees=[...root.querySelectorAll("[data-tree]")];for(const tree of trees)tree.onclick=()=>{const after=ui.collectionFocus(tree,root,"[data-tree]",()=>reset);tree.hidden=true;after()};reset.onclick=()=>trees.forEach(t=>t.hidden=false)',
);
add(
  "activity-list",
  "Activity list",
  "ListChecks",
  "ActivityList steps timeline status details",
  "harness",
  "Use compact text for progress, an optional duration and disclosure for additional detail.",
  "",
  '<UI.ActivityList items={[{id:"1",label:"Read files",state:"done",meta:"2s"},{id:"2",label:"Run checks",state:"failed",detail:"The fixture was unavailable."}]}/>',
  '<ol class="ply-activity" aria-label="Activity"><li data-status="done"><span>✓</span><span>Read files</span><small>2s</small></li><li data-status="failed"><span>!</span><details><summary>Run checks</summary>The fixture was unavailable.</details></li></ol>',
);
add(
  "decision-card",
  "Decision card",
  "Check",
  "DecisionCard approval request decision",
  "harness",
  "Explain the proposed operation and expose an explicit choice. Keep approval enforcement in the host.",
  'const [status,set]=useState("")',
  '<UI.DecisionCard title="Run the checks?" status={status} actions={status?<UI.Button onClick={()=>set("")}>Reset</UI.Button>:<><UI.Button onClick={()=>set("Allowed once")}>Allow once</UI.Button><UI.Button onClick={()=>set("Skipped")}>Skip</UI.Button></>}><code>npm test</code></UI.DecisionCard>',
  '<div class="ply-decision"><strong>Run the checks?</strong><code>npm test</code><div role="status"></div><div class="ply-action-bar">' +
    button("Allow once") +
    button("Skip") +
    button("Reset", "hidden") +
    "</div></div>",
  'const [allow,skip,reset]=root.querySelectorAll("button");function show(value){allow.hidden=skip.hidden=!!value;reset.hidden=!value;root.querySelector("[role=status]").textContent=value;(value?reset:allow).focus()}allow.onclick=()=>show("Allowed once");skip.onclick=()=>show("Skipped");reset.onclick=()=>show("")',
);
add(
  "follow-latest",
  "Follow latest",
  "ArrowDown",
  "FollowLatest followLatest streaming scroll unread chat log",
  "harness",
  "Follow new output while the reader is at the end. Scrolling up pauses following and reveals a return action.",
  "const [count,set]=useState(8)",
  '<><UI.FollowLatest><div role="log" aria-label="Updates" tabIndex={0} style={{height:116,overflow:"auto"}}>{Array.from({length:count},(_,i)=><p key={i}>Update {i+1}</p>)}</div></UI.FollowLatest><UI.Button onClick={()=>set(count+1)}>Add update</UI.Button></>',
  '<div class="ply-follow"><div role="log" aria-label="Updates" tabindex="0" style="height:116px;overflow:auto">' +
    Array.from({ length: 8 }, (_, i) => "<p>Update " + (i + 1) + "</p>").join(
      "",
    ) +
    "</div>" +
    button("Jump to latest", 'class="ply-jump" hidden').replace(
      'class="ply-btn" class="ply-jump"',
      'class="ply-btn ply-jump"',
    ) +
    "</div>" +
    button("Add update", "data-add"),
  'const log=root.querySelector("[role=log]");const dispose=ui.FollowLatest(log,root.querySelector(".ply-jump"));root.querySelector("[data-add]").onclick=()=>{const line=document.createElement("p");line.textContent="Update "+(log.children.length+1);log.append(line)}',
);
add(
  "version-history",
  "Version history",
  "History",
  "VersionHistory useVersionHistory versionHistory revisions restore",
  "mealtable",
  "Keep a bounded set of immutable snapshots for this record. Restoring discards that revision and its successors.",
  "const h=UI.useVersionHistory<number>(5);const [value,set]=useState(1)",
  '<><UI.Button onClick={()=>{h.push(value);set(value+1)}}>Edit revision {value}</UI.Button><UI.VersionHistory versions={h.versions} label={v=>"Revision "+v} onRestore={(v,i)=>{h.restore(i);set(v)}}/></>',
  button("Edit revision 1") + '<ol class="ply-history"></ol>',
  'const h=ui.versionHistory(5),edit=root.querySelector("button"),list=root.querySelector("ol");let value=1;function render(){edit.textContent="Edit revision "+value;list.replaceChildren();h.current().forEach((v,i)=>{const row=document.createElement("li"),b=document.createElement("button");b.className="ply-btn";b.textContent="Restore";b.onclick=()=>{value=h.restore(i);render();edit.focus()};row.append("Revision "+v,b);list.prepend(row)})}edit.onclick=()=>{h.push(value);value++;render()}',
);
add(
  "content-transition",
  "Content transition",
  "ArrowRight",
  "ContentTransition contentTransition replace forward back expand crossfade reflow shared success remove",
  "mealtable music",
  "Transition local content by identity. Use LayoutGroup for lists and PageTransition for routes. Honor reduced motion.",
  "const [index,set]=useState(0)",
  '<><UI.ContentTransition contentKey={index} preset={index?"forward":"back"} aria-live="polite">{index?"02 · Arrange":"01 · Record"}</UI.ContentTransition><UI.Button onClick={()=>set(index?0:1)}>Change step</UI.Button></>',
  '<div aria-live="polite">01 · Record</div>' + button("Change step"),
  'const line=root.querySelector("div"),motion=ui.ContentTransition(line);let next=false;root.querySelector("button").onclick=()=>{next=!next;motion.update(()=>line.textContent=next?"02 · Arrange":"01 · Record",next?"forward":"back")}',
);
