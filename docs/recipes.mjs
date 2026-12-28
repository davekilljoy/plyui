import {structures} from "./structure.mjs";
const snippets = {
 ...Object.fromEntries(structures.map(({id,react})=>[id,react])),
  "app-viewport": [
    "const [immersive,set]=useState(true)",
    '<UI.AppViewport embedded immersive={immersive} style={{height:290,borderRadius:14}} header={<UI.Metadata>Library · Recently played</UI.Metadata>} footer={<UI.Caption>Recorded in the north studio</UI.Caption>}><UI.FitGrid ratio={1} gap={10}>{["./cover.svg","./dawn.svg"].map(src=><UI.ArtworkCard key={src} alt="Studio artwork" src={src} glow="ambient"/>)}</UI.FitGrid><UI.FloatingDock><UI.Switch label="Immersive" checked={immersive} onChange={e=>set(e.target.checked)}/></UI.FloatingDock></UI.AppViewport>',
  ],
  "floating-dock": [
    "const [expanded,set]=useState(false)",
    '<UI.AppViewport embedded style={{height:220,borderRadius:12}}><img style={{width:"100%",height:"100%",objectFit:"cover"}} src="./night.svg" alt=""/><UI.FloatingDock overlay expanded={expanded}><UI.Button kind="quiet" aria-expanded={expanded} onClick={()=>set(!expanded)}><UI.Icon name="Music"/> {expanded?"Hide controls":"Audio"}</UI.Button>{expanded&&<UI.Switch label="Mute"/>}</UI.FloatingDock></UI.AppViewport>',
  ],
  "adaptive-layout": [
    "const [short,set]=useState(false)",
    '<><UI.Switch label="Short pane" checked={short} onChange={e=>set(e.target.checked)}/><UI.AdaptiveLayout style={{height:short?110:258}} rules={[{name:"strip",minAspect:2},{name:"stack",minHeight:200}]}>{({layout,width,height})=><div style={{display:"flex",alignItems:"center",justifyContent:"center",height:"100%",flexDirection:layout==="stack"?"column":"row",gap:15}}><UI.ImageFrame ratio="1" style={{width:layout==="stack"?150:62}} alt="" src="./cover.svg"/><div><strong>{layout}</strong><UI.Metadata>{width} × {height}</UI.Metadata></div></div>}</UI.AdaptiveLayout></>',
  ],
  "fit-grid": [
    "const [count,set]=useState(4), [mode,change]=useState('uniform')",
    '<><UI.Slider label="Tiles" min={1} max={9} value={count} onChange={set}/><select aria-label="Fit strategy" className="ply-input" value={mode} onChange={e=>change(e.target.value)}>{["uniform","balanced","fill","featured"].map(x=><option key={x}>{x}</option>)}</select><UI.FitGrid preference={mode as UI.GridOptions["preference"]} style={{height:260}} count={count} ratio={2/3} gap={10}>{Array.from({length:9},(_,i)=><UI.ArtworkCard key={i} src={["./night.svg","./cover.svg","./dawn.svg"][i%3]} alt={"Artwork "+(i+1)}/>)}</UI.FitGrid></>',
  ],
  "artwork-card": [
    "const [save,set]=useState(false);const [missing,toggle]=useState(false)",
    '<><UI.Switch label="Missing artwork" checked={missing} onChange={e=>toggle(e.target.checked)}/><div style={{width:"min(100%,220px)",margin:"10px auto"}}><UI.ArtworkCard zoomLabel="Zoom" src={missing?"":"./night.svg"} alt="Night ferry" ratio="1" glow="ambient" fallback="Artwork unavailable" caption="Night ferry" actions={<UI.Button aria-pressed={save} onClick={()=>set(!save)}>{save?"Saved":"Save"}</UI.Button>}/></div></>',
  ],
  "expandable-composer": [
    'const [text,set]=useState("Set a mood");const [listening,listen]=useState(false)',
    '<UI.AppViewport embedded style={{height:200}}><div style={{alignSelf:"center",textAlign:"center",overflowWrap:"anywhere"}}>{listening?"Listening demo · No audio captured":text}</div><UI.FloatingDock><UI.Composer expandable trigger="Set a mood" listening={listening} onListeningChange={listen} placeholder="Try quiet and bright" onSend={set}/></UI.FloatingDock></UI.AppViewport>',
  ],
  "async-search-picker": [
    'const [choice,set]=useState("")',
    '<><UI.AsyncSearchPicker label="Find artwork" height={148} placeholder="Search covers" search={async(q,signal)=>{await new Promise(resolve=>setTimeout(resolve,q==="day"?650:220));signal.throwIfAborted();if(q==="error")throw Error();return ["Night ferry","Daybreak","Midnight","Daylight"].filter(x=>x.toLowerCase().includes(q.toLowerCase()))}} itemKey={s=>s} renderItem={s=><UI.Entity name={s} leading={<UI.ImageFrame alt="" style={{width:32}} ratio="1" src={s.startsWith("Day")?"./dawn.svg":"./night.svg"}/>}/>} onChoose={set}/><output>{choice}</output></>',
  ],
  entity:
    '<div style={{display:"grid",gap:16}}>{["Arden Park","Maya Ellis","Jun Lee"].map((name,i)=><UI.Entity key={name} name={name} detail={["Producer","Engineer","Artist"][i]} leading={<UI.Avatar name={name} src={i===0?"./dawn.svg":undefined}/>} trailing={<UI.DataText>{["12 takes","8 takes","3 takes"][i]}</UI.DataText>}/>)}</div>',
  "navigation-rail": [
    'const [folder,select]=useState("Library")',
    '<div style={{height:220}}><UI.Workspace start={{title:"Folders",trigger:<UI.Icon name="PanelLeft"/>,sheetTrigger:<UI.Icon name="Menu"/>,width:152,collapsible:true,railWidth:68,collapseAt:300,content:({compact,close})=><UI.NavigationRail label="Folders" current={folder} compact={compact} onSelect={id=>{close();select(id)}} groups={[{label:"Studio",items:["Library","Star","Archive"].map((icon,i)=>{const id=["Library","Saved","Archive"][i];return {id,label:id,icon:<UI.Icon name={icon}/>}})}]}/>}}>{({startToggle})=><div style={{padding:10}}>{startToggle}<UI.Heading as="div">{folder}</UI.Heading><UI.Caption>{folder==="Library"?"All 24 sessions":folder==="Saved"?"6 favorites":"3 older mixes"}</UI.Caption></div>}</UI.Workspace></div>',
  ],
  "search-picker": [
    'const [song,set]=useState<string>("")',
    '<><UI.SearchPicker label="Find a track" placeholder="Track or artist" height={174} items={["Amber coast","Sunrise","Night ferry","Tide pools","White pines"]} itemKey={s=>s} searchText={s=>s+" Arden Park"} renderItem={s=><UI.Entity name={s} detail="Arden Park" leading={<UI.Icon name="Music"/>} trailing={<UI.Icon name="ChevronRight"/>}/>} onChoose={set}/>{song&&<UI.OpenDialog title={song} sheet onClose={()=>set("")}><UI.ImageFrame ratio="2" alt="" src="./dawn.svg"/><UI.Heading as="div">Arden Park</UI.Heading><UI.Caption>Studio session · Stereo · 48 kHz</UI.Caption></UI.OpenDialog>}</>',
  ],
  "open-dialog": [
    'const [view,open]=useState("")',
    '<><UI.Button onClick={()=>open("Details")}>Details</UI.Button><UI.Button onClick={()=>open("Credits")}>Credits</UI.Button>{view&&<UI.OpenDialog title={view} onClose={()=>open("")} sheet={view==="Credits"}><UI.Entity name="Amber coast" detail={view==="Credits"?"Recorded by Arden Park":"Stereo master · 4:18"}/></UI.OpenDialog>}</>',
  ],
  "comparison-bar": [
    "const [hours,set]=useState(12)",
    '<div><div style={{display:"flex",justifyContent:"space-between"}}><strong>Design · {hours} h</strong><strong>Build · {40-hours} h</strong></div><UI.ComparisonBar start={hours} end={40-hours}/><UI.Slider label="Design hours" min={0} max={40} value={hours} onChange={set}/></div>',
  ],
  "selection-board": [
    'const [ids,set]=useState<string[]>(["Research","Build"])',
    '<UI.SelectionBoard selected={ids} onChange={set} height={200} format={n=>n+" h"} groups={[{label:"Design",items:[{id:"Research",label:"Research",amount:4},{id:"Prototype",label:"Prototype",amount:8},{id:"Review",label:"Review",amount:2}]},{label:"Delivery",items:[{id:"Build",label:"Build",amount:10},{id:"Test",label:"Test",amount:3},{id:"Release",label:"Release",amount:1}]}]} header={totals=><UI.Heading as="div">{totals[0]+totals[1]} hours planned</UI.Heading>}/>',
  ],
  "priority-table":
    '<UI.DataTable compact searchable={false} label="Takes" rows={["High tide","Starboard","Night ferry"].map((name,i)=>({name,take:i+1,time:42+i*16}))} columns={[{name:"Recording",value:r=>r.name},{name:"Take",priority:"secondary",value:r=>r.take},{name:"Studio",priority:"tertiary",value:()=>"West"},{name:"Seconds",value:r=>r.time}]}/>',
  "scroll-area": [
    "const [short,set]=useState(false)",
    '<UI.ScrollArea label="Recordings" style={{height:286,background:"var(--ply-panel)",border:"1px solid var(--ply-line)",borderRadius:12, "--ply-row-padding":"10px 12px"} as import("react").CSSProperties} fade="both"><UI.StickyHeader treatment="blur"><strong>Recordings</strong><UI.Button size="sm" onClick={()=>set(!short)}>{short?"Show all":"Show one"}</UI.Button></UI.StickyHeader><UI.ScrollProgress/><UI.MediaList aria-label="Track list">{["Amber Coast","Sundial","Night Ferry","Low Water","Atlas","Silver Lake","Blue Hour","Homeward"].slice(0,short?1:8).map((title,i)=><UI.LedgerRow key={title} number={"0"+(i+1)} order={i} leading={<UI.ImageFrame style={{width:34}} ratio="1" alt="" src={["./cover.svg","./dawn.svg","./night.svg"][i%3]}/>}><div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:6}}><strong>{title}</strong><UI.DataText>{["04:18","03:07","05:26"][i%3]}</UI.DataText></div></UI.LedgerRow>)}</UI.MediaList><UI.StickyFooter><UI.Metadata>{short?"1 track":"8 tracks"} · Studio takes</UI.Metadata></UI.StickyFooter></UI.ScrollArea>',
  ],
  "sticky-header": [
    "const [short,set]=useState(false)",
    '<UI.ScrollArea label="Recordings" style={{height:286,background:"var(--ply-panel)",border:"1px solid var(--ply-line)",borderRadius:12, "--ply-row-padding":"10px 12px"} as import("react").CSSProperties} ><UI.StickyHeader treatment="blur"><strong>Recordings</strong><UI.Button size="sm" onClick={()=>set(!short)}>{short?"Show all":"Show one"}</UI.Button></UI.StickyHeader><UI.MediaList aria-label="Track list">{["Amber Coast","Sundial","Night Ferry","Low Water","Atlas","Silver Lake","Blue Hour","Homeward"].slice(0,short?1:8).map((title,i)=><UI.LedgerRow key={title} number={"0"+(i+1)} order={i} leading={<UI.ImageFrame style={{width:34}} ratio="1" alt="" src={["./cover.svg","./dawn.svg","./night.svg"][i%3]}/>}><div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:6}}><strong>{title}</strong><UI.DataText>{["04:18","03:07","05:26"][i%3]}</UI.DataText></div></UI.LedgerRow>)}</UI.MediaList></UI.ScrollArea>',
  ],
  "sticky-footer": [
    "const [short,set]=useState(false)",
    '<UI.ScrollArea label="Recordings" style={{height:286,background:"var(--ply-panel)",border:"1px solid var(--ply-line)",borderRadius:12, "--ply-row-padding":"10px 12px"} as import("react").CSSProperties} fade="end" fadeSize="sm"><UI.MediaList aria-label="Track list">{["Amber Coast","Sundial","Night Ferry","Low Water","Atlas","Silver Lake","Blue Hour","Homeward"].slice(0,short?1:8).map((title,i)=><UI.LedgerRow key={title} number={"0"+(i+1)} order={i} leading={<UI.ImageFrame style={{width:34}} ratio="1" alt="" src={["./cover.svg","./dawn.svg","./night.svg"][i%3]}/>}><div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:6}}><strong>{title}</strong><UI.DataText>{["04:18","03:07","05:26"][i%3]}</UI.DataText></div></UI.LedgerRow>)}</UI.MediaList><UI.StickyFooter treatment="gradient"><UI.Metadata>{short?"1 track":"8 tracks"}</UI.Metadata><UI.Button size="sm" onClick={()=>set(!short)}>{short?"Show all":"Show one"}</UI.Button></UI.StickyFooter></UI.ScrollArea>',
  ],
  "scroll-shadow": [
    "const [short,set]=useState(false)",
    '<UI.ScrollArea label="Recordings" style={{height:286,background:"var(--ply-panel)",border:"1px solid var(--ply-line)",borderRadius:12, "--ply-row-padding":"10px 12px"} as import("react").CSSProperties} ><UI.StickyHeader treatment="blur"><strong>Recordings</strong><UI.Button size="sm" onClick={()=>set(!short)}>{short?"Show all":"Show one"}</UI.Button></UI.StickyHeader><UI.ScrollShadow size="md" intensity={.8}/><UI.MediaList aria-label="Track list">{["Amber Coast","Sundial","Night Ferry","Low Water","Atlas","Silver Lake","Blue Hour","Homeward"].slice(0,short?1:8).map((title,i)=><UI.LedgerRow key={title} number={"0"+(i+1)} order={i} leading={<UI.ImageFrame style={{width:34}} ratio="1" alt="" src={["./cover.svg","./dawn.svg","./night.svg"][i%3]}/>}><div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:6}}><strong>{title}</strong><UI.DataText>{["04:18","03:07","05:26"][i%3]}</UI.DataText></div></UI.LedgerRow>)}</UI.MediaList></UI.ScrollArea>',
  ],
  "collapsing-header": [
    "const [short,set]=useState(false)",
    '<UI.ScrollArea label="Recordings" style={{height:286,background:"var(--ply-panel)",border:"1px solid var(--ply-line)",borderRadius:12, "--ply-row-padding":"10px 12px"} as import("react").CSSProperties} fade="end"><UI.CollapsingHeader title="Recordings" treatment="blur"><UI.Button size="sm" onClick={()=>set(!short)}>{short?"Show all":"Show one"}</UI.Button></UI.CollapsingHeader><UI.MediaList aria-label="Track list">{["Amber Coast","Sundial","Night Ferry","Low Water","Atlas","Silver Lake","Blue Hour","Homeward"].slice(0,short?1:8).map((title,i)=><UI.LedgerRow key={title} number={"0"+(i+1)} order={i} leading={<UI.ImageFrame style={{width:34}} ratio="1" alt="" src={["./cover.svg","./dawn.svg","./night.svg"][i%3]}/>}><div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:6}}><strong>{title}</strong><UI.DataText>{["04:18","03:07","05:26"][i%3]}</UI.DataText></div></UI.LedgerRow>)}</UI.MediaList></UI.ScrollArea>',
  ],
  "scroll-progress": [
    "const [short,set]=useState(false)",
    '<UI.ScrollArea label="Recordings" style={{height:286,background:"var(--ply-panel)",border:"1px solid var(--ply-line)",borderRadius:12, "--ply-row-padding":"10px 12px"} as import("react").CSSProperties} ><UI.StickyHeader treatment="blur"><strong>Recordings</strong><UI.Button size="sm" onClick={()=>set(!short)}>{short?"Show all":"Show one"}</UI.Button></UI.StickyHeader><UI.ScrollProgress/><UI.MediaList aria-label="Track list">{["Amber Coast","Sundial","Night Ferry","Low Water","Atlas","Silver Lake","Blue Hour","Homeward"].slice(0,short?1:8).map((title,i)=><UI.LedgerRow key={title} number={"0"+(i+1)} order={i} leading={<UI.ImageFrame style={{width:34}} ratio="1" alt="" src={["./cover.svg","./dawn.svg","./night.svg"][i%3]}/>}><div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:6}}><strong>{title}</strong><UI.DataText>{["04:18","03:07","05:26"][i%3]}</UI.DataText></div></UI.LedgerRow>)}</UI.MediaList></UI.ScrollArea>',
  ],
  "scroll-fade": [
    'const [mode,set]=useState("mask")',
    '<><UI.RadioGroup label="Treatment" options={["mask","gradient","blur"]} segmented value={mode} onChange={set} size="sm"/><UI.ScrollArea label="Albums" axis="horizontal"><UI.ScrollFade treatment={mode as "mask"|"gradient"|"blur"} size="lg"/>{["Amber Coast","Sundial","Night Ferry","Low Water","Atlas","Silver Lake"].map((title,i)=><div key={title} style={{width:146,padding:5}}><UI.ImageFrame ratio="1" src={["./cover.svg","./dawn.svg","./night.svg"][i%3]} alt=""/><strong>{title}</strong></div>)}</UI.ScrollArea></>',
  ],
  "art-direction":
    '<UI.Hero style={{padding:"14px 20px 0"}}><UI.ImageFrame src="./dawn.svg" alt="Sunrise over layered hills" ratio="2 / 1" glow fade="bottom" caption="Daybreak · 06:18"/><UI.Vignette strength={.08}/></UI.Hero>',
  editorial:
    '<div style={{display:"grid",gap:9,"--ply-display":"Georgia,serif", "--ply-display-size":"36px"} as import("react").CSSProperties}><UI.Overline>Field notes · No. 12</UI.Overline><UI.Display as="div">The tidal hour</UI.Display><UI.Prose>At low tide the path returns, a line of dark stones across the bay.</UI.Prose><UI.Metadata><UI.DataText>18:42 UTC</UI.DataText><UI.Caption>Isle of Skye</UI.Caption></UI.Metadata></div>',
  ledger:
    '<UI.MediaList aria-label="Recordings">{["Amber Coast","Sundial","Night Ferry"].map((title,i)=><UI.LedgerRow key={title} number={"0"+(i+1)} order={i} leading={<UI.ImageFrame style={{width:38}} ratio="1" alt="" src={["./cover.svg","./dawn.svg","./night.svg"][i]}/>} meta={<UI.DataText>{["04:18","03:07","05:26"][i]}</UI.DataText>}><strong>{title}</strong><UI.Metadata>Studio take {i+1}</UI.Metadata></UI.LedgerRow>)}</UI.MediaList>',
  surfaces: [
    'const [depth,set]=useState("Soft")',
    '<><UI.RadioGroup label="Elevation" options={["Flat","Soft","Lift","High"]} value={depth} segmented onChange={set} size="sm"/><UI.Surface level={["Flat","Soft","Lift","High"].indexOf(depth) as UI.Depth}><UI.Spotlight at="10% 0%" strength={.18}/><UI.Overline>Volume one</UI.Overline><UI.Ornament><UI.Icon name="Sun"/></UI.Ornament><UI.Heading as="div">Morning light</UI.Heading></UI.Surface></>',
  ],
  palette: [
    'const [theme,set]=useState("Ink");const ink=theme==="Ink"',
    '<><UI.RadioGroup label="Palette" options={["Ink","Mist"]} value={theme} onChange={set} segmented/><UI.Palette recipe={ink?{background:"#151924",ink:"#fafaff",accent:"#a7baff"}:{background:"#eef8f5",ink:"#142923",accent:"#126958"}} style={{padding:18,borderRadius:14}}><UI.Overline>Private collection</UI.Overline><UI.Prose>Six recordings</UI.Prose><div className="ply-toolbar"><UI.Button kind="solid">Play all</UI.Button><UI.Button>Shuffle</UI.Button></div></UI.Palette></>',
  ],
  icons: [
    'const [q,search]=useState("");const [active,set]=useState("Music");const results=UI.iconNames.filter(n=>n.toLowerCase().includes(q.toLowerCase()))',
    '<><UI.Field label="Find an icon" value={q} onChange={e=>search(e.target.value)}/><div className="ply-toolbar" style={{maxHeight:156,overflow:"auto",padding:6}}>{results.map(n=><UI.Button key={n} data-icon kind={active===n?"solid":"quiet"} title={n} aria-label={n} aria-pressed={active===n} onClick={()=>set(n)}><UI.Icon name={n}/></UI.Button>)}{!results.length&&<span>No matching icons</span>}</div><UI.Metadata><UI.Icon name={active} size={22}/><code>{\' <Icon name="\'+active+\'"/>\'}</code></UI.Metadata></>',
  ],
  radar: [
    'const [mode,set]=useState("Room A")',
    '<><UI.RadioGroup label="Room" segmented options={["Room A","Room B"]} value={mode} onChange={set}/><UI.RadarChart label={mode} max={5} values={mode==="Room A"?[4,3,2,4,3,5]:[3,5,4,2,4,3]} labels={["Clarity","Space","Bass","Depth","Tone","Detail"]}/></>',
  ],
  sparkline:
    '<div><UI.Metadata>Weekly plays</UI.Metadata><UI.Heading as="div">1,284</UI.Heading><UI.Sparkline label="Recent plays" values={[32,23,35,33,48,51,39,53,50,58,65]}/></div>',
  "line-chart":
    '<UI.LineChart label="Visits" labels={["Mon","Tue","Wed","Thu","Fri","Sat","Sun"]} values={[19,32,27,38,43,39,52]}/>',
  "area-chart":
    '<UI.AreaChart label="Listening hours" labels={["Jan","Feb","Mar","Apr","May","Jun"]} values={[2,5,3,8,7,12]}/>',
  donut:
    '<UI.DonutChart label="Library" values={[31,18,12]} labels={["Albums","Singles","EPs"]}/>',
  meter:
    '<><UI.Meter label="Depth" max={5} value={3.2} precision={1}/><UI.Meter label="Clarity" max={5} value={4.6} precision={1}/><UI.Meter label="Detail" max={5} value={2.7} precision={1}/></>',
  combobox: [
    'const [city,set]=useState("Lisbon")',
    '<UI.Combobox label="City" value={city} onChange={set} options={["Lisbon","Lisle","London","Madrid","Milan","Paris","Porto","Rome"]}/>',
  ],
  "multi-select": [
    'const [genres,set]=useState(["Ambient"])',
    '<UI.MultiSelect label="Genres" value={genres} onChange={set} options={["Ambient","Classical","Disco","Folk","Jazz","Soul"]}/>',
  ],
  "date-picker": [
    'const [day,set]=useState("2028-02-29")',
    '<UI.DatePicker label="Release date" value={day} onChange={set}/>',
  ],
  "date-range": [
    'const [range,set]=useState<UI.DateRange>(["2028-02-26","2028-03-05"])',
    '<UI.DateRangePicker label="Stay dates" value={range} onChange={set}/>',
  ],
  "upload-queue":
    "<UI.UploadQueue upload={async (_file,{signal,progress})=>{for(let i=1;i<=25;i++){await new Promise(resolve=>setTimeout(resolve,120));if(signal.aborted)return;progress(i/25)}}}/>",
  "streaming-chat":
    '<UI.StreamingChat stream={async function* (prompt,signal){for(const word of ("For “"+prompt+"”, I would start with the smallest change. This reply is generated locally for the preview.").split(" ")){await new Promise(resolve=>setTimeout(resolve,145));if(signal.aborted)return;yield word+" "}}}/>',
  "virtual-grid": [
    'const [rows]=useState(()=>Array.from({length:10000},(_,i)=>({id:i+1,name:"Track "+(i+1),plays:45000-i,album:["Tide","Noon","Still"][i%3],duration:"3:"+String(i%60).padStart(2,"0")})))',
    '<UI.VirtualGrid label="Recordings" height={245} rows={rows} rowKey={r=>r.id} pinned={1} columns={[{name:"Title",value:r=>r.name,width:118},{name:"Album",value:r=>r.album,width:148},{name:"Length",value:r=>r.duration,width:116},{name:"Plays",value:r=>r.plays,width:118,align:"end"}]}/>',
  ],
  "snap-sheet":
    '<UI.Dialog sheet="bottom" snapPoints={[.45,.68,.86]} title="Playback queue" trigger="Show queue">{["Amber Coast","Northbound","Low Tide","Night Ferry","Sundial","West Wind","Sienna","Horizon"].map((s,i)=><p key={s}>{i+1} · {s}</p>)}</UI.Dialog>',
  "page-transition": [
    "const [detail,open]=useState(false)",
    '<UI.PageTransition pageKey={detail?"track":"library"} direction={detail?"forward":"back"}>{detail?<div style={{display:"grid",gap:12}}><UI.Button onClick={()=>open(false)}>Back to library</UI.Button><img data-ply-layout="art" src="./cover.svg" alt="" style={{width:"min(100%,200px)",justifySelf:"center",borderRadius:14}}/><strong data-page-focus="" tabIndex={-1}>Amber Coast</strong><span className="ply-help">Side A · 04:18</span></div>:<div style={{display:"grid",gap:12}}><strong data-page-focus="" tabIndex={-1}>Library</strong><UI.Button onClick={()=>open(true)}><img data-ply-layout="art" src="./cover.svg" alt="" style={{width:46,borderRadius:6}}/>Open Amber Coast</UI.Button></div>}</UI.PageTransition>',
  ],
  "motion-list": [
    'const [tracks,set]=useState(["Amber Coast","Sundial","Night Ferry"]);const [history,save]=useState<string[][]>([]);function update(next:string[]){save([...history,tracks]);set(next)}',
    '<div><div className="ply-toolbar"><strong style={{flex:1}}>Up next</strong><UI.Button aria-disabled={!history.length} onClick={()=>{if(!history.length)return;set(history[history.length-1]);save(history.slice(0,-1))}}>Undo</UI.Button></div><UI.MotionList label="Up next" items={tracks} itemKey={t=>t}>{(t,i)=><div className="ply-toolbar"><span style={{display:"flex",alignItems:"center",gap:10,flex:"1 1 110px",fontWeight:550,fontSize:14}}><img src={t==="Amber Coast"?"./cover.svg":t==="Sundial"?"./dawn.svg":"./night.svg"} alt="" width={36} height={36} style={{objectFit:"cover",borderRadius:7}}/>{t}</span><UI.Button size="sm" kind="quiet" aria-label={"Play "+t+" first"} aria-disabled={!i} onClick={()=>i&&update([t,...tracks.filter(x=>x!==t)])}>First</UI.Button><UI.Button size="sm" aria-label={"Remove "+t} onClick={e=>{e.currentTarget.closest("ul")?.previousElementSibling?.querySelector("button")?.focus();update(tracks.filter(x=>x!==t))}}>Remove</UI.Button></div>}</UI.MotionList><output className="ply-help">{tracks.length?tracks.length+" in queue":"Queue empty"}</output></div>',
  ],
  "shared-layout": [
    "const [large,toggle]=useState(false)",
    '<UI.LayoutGroup><div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:16,flexDirection:large?"column":"row",minHeight:252,flexWrap:"wrap"}}><img data-ply-layout="album" src="./cover.svg" alt="" style={{borderRadius:12,width:large?"min(100%, 180px)":72,aspectRatio:"1",objectFit:"cover"}}/><div data-ply-layout="title"><strong>Amber Coast</strong><div className="ply-help">Side A · 04:18</div></div></div><UI.Button aria-expanded={large} onClick={()=>toggle(!large)}>{large?"Collapse":"Expand"} artwork</UI.Button></UI.LayoutGroup>',
  ],
  "bottom-sheet":
    '<UI.Dialog sheet="bottom" title="Playback" trigger="Playback settings"><p>Stop playing after this track or keep the queue going.</p><UI.Switch label="Autoplay" defaultChecked/></UI.Dialog>',
  stepper: [
    "const [count,set]=useState(4)",
    '<div className="ply-toolbar">Guests<UI.Stepper label="guests" min={1} max={8} value={count} onChange={set}/></div>',
  ],
  "calendar-grid": [
    'const [date,pick]=useState("2026-11-03");const events=[{id:"a",title:"Intake",date:"2026-11-03",start:540,end:630,detail:"Room 1"},{id:"b",title:"Consult",date:"2026-11-03",start:600,end:660,detail:"Room 2"},{id:"c",title:"Rounds",date:"2026-11-04",start:570,end:675,detail:"Ward 4"}]',
    "<UI.CalendarGrid date={date} onDateChange={pick} firstHour={9} lastHour={12} events={events} details={e=><p>{e.detail} · {UI.formatMinute(e.start)} – {UI.formatMinute(e.end)}</p>}/>",
  ],
  "calendar-month": [
    'const [date,pick]=useState("2028-02-29")',
    '<div style={{maxWidth:300,width:"100%",margin:"auto"}}><UI.CalendarMonth date={date} onDateChange={pick} weekStartsOn={0}/><output>{UI.formatDay(date,{dateStyle:"full"})}</output></div>',
  ],
  workspace: [
    'const [folder,select]=useState("Drafts")',
    '<UI.Workspace start={{title:"Folders",width:160,collapseAt:480,content:<>{["Drafts","Sent"].map(f=><UI.Button key={f} kind={folder===f?"solid":"quiet"} onClick={()=>select(f)}>{f}</UI.Button>)}</>}} end={{title:"Details",collapsible:true,collapseAt:720,width:190,content:<p>{folder==="Drafts"?"Last edited today":"Delivered yesterday"}</p>}}>{({startToggle,endToggle})=><div style={{padding:12}}><div className="ply-toolbar">{startToggle}{endToggle}</div><h3>{folder}</h3><p>{folder==="Drafts"?"Spring exhibition invite":"Studio booking"}</p></div>}</UI.Workspace>',
  ],
  "code-review":
    '<UI.CodeReview files={[{path:"theme.css",oldStart:18,newStart:18,lines:[{kind:"context",text:".card {"},{kind:"remove",text:"  padding: 0;"},{kind:"add",text:"  padding: 1rem;"},{kind:"add",text:"  gap: 8px;"},{kind:"context",text:"}"}]},{path:"notes.md",lines:[{kind:"add",text:"Use the new spacing scale."}]}]}/>',
  "rich-table":
    '<UI.DataTable label="Warehouse stock" rows={[{sku:"A1",name:"Linen",qty:120},{sku:"B3",name:"Canvas",qty:8},{sku:"F4",name:"Cotton",qty:32}]} rowKey={r=>r.sku} pageSize={2} columns={[{name:"Material",value:r=>r.name},{name:"Stock",value:r=>r.qty,format:r=>r.qty+" m",tone:r=>r.qty<10?"error":"good"},{name:"Record",sortable:false,value:r=>r.sku,render:r=><UI.Dialog title={r.name} trigger={r.sku}>{r.qty} metres in stock</UI.Dialog>}]}/> ',

  sizes: [
    'const [value,pick]=useState("md")',
    '<>{(["sm","md","lg"] as const).map((size,i)=>{const label=["Small","Medium","Large"][i];return <div key={size} data-ply-size={size} style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) auto",gap:8}}><input className="ply-input" aria-label={label+" project"} defaultValue={label+" project"}/><UI.Button aria-label={"Select "+label} aria-pressed={size===value} onClick={()=>pick(size)}>Select</UI.Button></div>})}</>',
  ],
  compare:
    '<UI.Compare label="Compare sunrise and moonlight" before={{src:"./dawn.svg",alt:"River at sunrise"}} after={{src:"./night.svg",alt:"Blue fjord at night"}}/>',
  async: [
    "const [failed,setFailed]=useState(false)",
    '<><UI.AsyncButton label="Save changes" action={async signal=>{await new Promise(resolve=>setTimeout(resolve,850));if(signal.aborted)return;setFailed(!failed);if(!failed)throw Error("Simulated failure")}}/><output>{failed?"Demo connection lost. Try again.":""}</output></>',
  ],
  number: [
    'const [period,set]=useState("Day")',
    '<><div><UI.AnimatedNumber value={period==="Day"?128:period==="Week"?874:3248}/> plays</div><UI.RadioGroup label="Playback" segmented options={["Day","Week","Month"]} value={period} onChange={set}/></>',
  ],
  transitions: [
    'const [view,set]=useState<{index:number,effect:"ripple"|"dissolve"|"flute"|"prism"}>({index:0,effect:"ripple"})',
    '<><UI.TransitionImage images={[{src:"./dawn.svg",alt:"Sunrise over an amber river"},{src:"./night.svg",alt:"Moonlight over a blue fjord"}]} index={view.index} effect={view.effect}/><div className="ply-toolbar">{(["ripple","dissolve","flute","prism"] as const).map(effect=><UI.Button key={effect} onClick={()=>set(v=>({index:1-v.index,effect}))}>{effect}</UI.Button>)}</div></>',
  ],
  flourish:
    '<div className="ply-toolbar">{(["glint","pulse","spark","silk"] as const).map(effect=><UI.Button key={effect} effect={effect} kind="solid">{effect}</UI.Button>)}</div>',
  player:
    '<UI.MediaPlayer title="Amber Coast" artist="Ply Studio" cover="./cover.svg" src="./sample.wav"/>',
  chart:
    '<UI.BarChart label="Minutes" points={["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map((label,i)=>({label,value:[32,54,42,79,58,92,68][i]}))} format={n=>n+" min"}/>',
  buttons: [
    'const [action,set]=useState("")',
    '<div className="ply-toolbar"><UI.Button effect="glint" kind="solid" onClick={()=>set("New project")}>New</UI.Button><UI.Button onClick={()=>set("Export")}>Export</UI.Button><UI.Button kind="quiet" onClick={()=>set("")}>Cancel</UI.Button><output>{action}</output></div>',
  ],
  switch:
    '<div className="ply-toolbar"><UI.Switch label="Normalize volume" defaultChecked/><UI.Switch label="Crossfade tracks"/></div>',
  segment: [
    'const [period,set]=useState("Day")',
    '<UI.RadioGroup label="Period" segmented options={["Day","Week","Month"]} value={period} onChange={set}/>',
  ],
  range: [
    "const [level,set]=useState(65)",
    '<UI.Slider label="Volume" value={level} onChange={set}/>',
  ],
  field:
    '<UI.Field label="Playlist name" hint="Enter up to 40 characters" required maxLength={40}/>',
  select:
    '<UI.Select label="Quality"><option>Automatic</option><option>High</option><option>Lossless</option></UI.Select>',
  checkbox: '<UI.Checkbox label="Include cover art" defaultChecked/>',
  radio: [
    'const [device,set]=useState("Speakers")',
    '<UI.RadioGroup label="Output" options={["Speakers","Headphones"]} value={device} onChange={set}/>',
  ],
  chips: [
    "const [selected,set]=useState(true)",
    "<UI.Chip selected={selected} onClick={()=>set(!selected)}>Ambient</UI.Chip>",
  ],
  tabs: '<UI.Tabs label="Library" items={[{name:"Recent",content:"Amber Coast"},{name:"Saved",content:"Northbound"}]}/>',
  disclosure:
    '<UI.Accordion single><UI.Disclosure label="Recording credits">Composed, recorded and mixed by Ply Studio.</UI.Disclosure><UI.Disclosure label="Audio format">Mono WAV · 16-bit PCM · 22.05 kHz</UI.Disclosure><UI.Disclosure label="Offline playback">The full track travels with this catalog, so you can listen without a connection.</UI.Disclosure></UI.Accordion>',
  badge: '<UI.Badge tone="good">Synced</UI.Badge>',
  progress: [
    "const [value,set]=useState(60)",
    '<><UI.Progress label="Export" max={100} value={value}/><UI.Button onClick={()=>set(value===100?0:value+20)}>Advance · {value}%</UI.Button></>',
  ],
  skeleton: '<UI.Skeleton label="Loading track"/>',
  dialog: [
    "const formId=useId()",
    '<UI.Dialog trigger="Details" title="Recording" description="24 seconds · WAV" footer={<UI.Button type="submit" form={formId} kind="solid">Save changes</UI.Button>}><form id={formId} method="dialog"><UI.Field required label="Track name" defaultValue="Amber Coast"/></form></UI.Dialog>',
  ],
  sheet:
    '<UI.Dialog sheet trigger="Playback settings" title="Playback"><UI.Switch label="Repeat playlist"/></UI.Dialog>',
  command: [
    'const [last,set]=useState("")',
    '<UI.Dialog title="Commands" trigger="Find a command"><UI.Commands items={["New playlist","Show queue","Settings"]} onChoose={set}/><output>{last}</output></UI.Dialog>',
  ],
  queue: [
    'const [items,set]=useState(["Amber Coast","Northbound","Low Tide"])',
    "<UI.ReorderList items={items} onChange={set}/>",
  ],
  toast: [
    "const [saved,set]=useState(false)",
    '<><UI.Button onClick={()=>set(!saved)}>{saved?"Undo":"Save"}</UI.Button><UI.Toast>{saved?"Saved to demo library":null}</UI.Toast></>',
  ],
  steps:
    '<UI.TaskSteps steps={[{name:"Read metadata",state:"Done"},{name:"Review matches",state:"Review",current:true},{name:"Import tracks",state:"Waiting"}]}/>',
  table:
    '<UI.Table aria-label="Track times"><thead><tr><th>Title</th><th>Time</th></tr></thead><tbody><tr><td>Amber Coast</td><td>0:24</td></tr></tbody></UI.Table>',
  empty:
    '<UI.Empty title="No playlists yet"><p>Group favorite tracks for later.</p></UI.Empty>',
  popover:
    '<UI.Popover trigger="Audio format">Full detail with larger files.</UI.Popover>',
  "page-header":
    '<UI.PageHeader title="Recordings" subtitle="Studio archive" primaryAction={<UI.Dialog trigger="New session" title="Session"><UI.Field label="Session name"/></UI.Dialog>}/>',
  "data-table": [
    'const rows=[{name:"Amber Coast",artist:"Ply Studio",seconds:24},{name:"Northbound",artist:"Arden",seconds:194},{name:"Low Tide",artist:"Vale",seconds:242},{name:"White Pines",artist:"Eden",seconds:83}]',
    '<UI.DataTable label="Recordings" rows={rows} rowKey={r=>r.name} columns={[{name:"Title",value:r=>r.name},{name:"Artist",value:r=>r.artist},{name:"Seconds",value:r=>r.seconds}]} pageSize={3}/>',
  ],
  split:
    '<UI.Tabs split label="Playlists" items={["Morning","Travel","Focus"].map(name=>({name,content:<UI.Switch label={"Download "+name}/>}))}/>',
  form: [
    'const [status,set]=useState("")',
    '<UI.SettingsForm onSubmit={e=>{e.preventDefault();set("Saved locally for this demo")}}><UI.Field label="Display name" required/><UI.Field type="email" label="Email" required/><UI.Button type="submit" kind="solid">Save</UI.Button><output>{status}</output></UI.SettingsForm>',
  ],
  conversation: [
    "const [messages,set]=useState<string[]>([])",
    '<><UI.Conversation label="Chat"><UI.Message author="system">Studio session started</UI.Message><UI.Message author="human">What did I save?</UI.Message><UI.Message author="assistant">Amber Coast</UI.Message>{messages.map((text,i)=><UI.Message author="human" key={i}>{text}</UI.Message>)}</UI.Conversation><UI.Composer onSend={text=>set(m=>[...m,text])}/></>',
  ],
  inline: [
    "const [saved,set]=useState(false)",
    '<UI.Message author="assistant">Found in <UI.Pill>Morning</UI.Pill><UI.InlineCard><div>Amber Coast.wav<small>24 seconds</small></div><UI.Button kind="solid" effect="spark" aria-pressed={saved} onClick={()=>set(!saved)}>{saved?"Saved":"Save"}</UI.Button></UI.InlineCard></UI.Message>',
  ],
  suggestions: [
    'const [reply,set]=useState("")',
    '<><UI.Composer suggestions={["Summarize","Show credits"]} onSend={set}/><output>{reply}</output></>',
  ],
  voice: "<UI.Microphone/>",
};
export function recipe(id) {
  if (!snippets[id]) throw Error("Missing React example " + id);
  const [state, view] = Array.isArray(snippets[id])
    ? snippets[id]
    : ["", snippets[id]];
  return `import * as UI from '@davekilljoy/plyui/react'
 import '@davekilljoy/plyui/styles.css'
 ${state.includes("useRef") ? "import {useRef,useState} from 'react'" : state.includes("useId") ? "import {useId} from 'react'" : state.includes("useState") ? "import {useState} from 'react'" : ""}
 export default function Example(){${state};
 return (${view})}`;
}
