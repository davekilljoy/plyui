// FilterBar HTML and ui.facetCounts setup are registered by docs/collections.mjs through structures.
const dock =
  '<div data-ply-dock="bottom"><button class="ply-btn">Shuffle</button></div>';
const card =
  '<article data-ply-artwork data-glow="ambient"><img alt="Dawn" src="./dawn.svg"><span class="ply-artwork-caption">Dawn</span></article>';
const grid =
  '<div data-ply-grid data-fit="fill" data-gap="12">' +
  card.repeat(4) +
  "</div>";
const shell = (body) =>
  '<div style="height:380px"><div data-ply-viewport data-embedded="true" data-immersive>' +
  body +
  "</div></div>";
import {structures} from "./structure.mjs";
export const vanilla = {
  ...Object.fromEntries(structures.map(({id,html,setup})=>[id,[html,setup]])),
  // ui.ProfileChart({label:"Room",labels:["Tone","Depth","Space"],values:[2,0,null],max:5}) pairs a complete radar with its meters. Unknown scores stay visible as gaps.
  radar:['<div class="plot"></div>', 'root.querySelector(".plot").replaceChildren(ui.RadarChart({label:"Room A", labels:["Clarity","Space","Bass","Depth","Tone","Detail"], values:[4,3,2,4,3,5], max:5}))'],
  meter:['<div class="measures"></div>', 'root.querySelector(".measures").replaceChildren(ui.Meter({label:"Depth",value:3.2,max:5,precision:1}),ui.Meter({label:"Clarity",value:4.6,max:5,precision:1}))'],
  "app-viewport": [shell(grid + dock)],
  "floating-dock": [shell(dock)],
  "adaptive-layout": [
    `<div data-ply-adaptive='[{"name":"wide","minWidth":540,"minAspect":1.2}]' style="height:240px">Available layout</div>`,
    `const region=root.querySelector("[data-ply-adaptive]"); const paint=()=>region.textContent=region.dataset.layout; region.addEventListener("ply:layout",paint); paint()`,
  ],
  "fit-grid": ['<div style="height:320px">' + grid + "</div>"],
  "artwork-card": ['<div style="width:160px">' + card.replace('data-ply-artwork','data-ply-artwork data-zoom-label="Zoom"') + "</div>"],
  "expandable-composer": [
    shell(
      '<div data-ply-dock><div data-ply-composer><button class="ply-btn" data-open>Set a mood</button><form hidden><button type="button" data-close class="ply-btn">Close</button><textarea aria-label="Mood" rows="1"></textarea><button class="ply-btn" type="submit">Send</button></form></div></div>',
    ),
    'root.addEventListener("ply:send",event=>console.log(event.detail))',
  ],
  "async-search-picker": [
    '<div class="search"><input class="ply-input" type="search" aria-label="Search movies"></div>',
    `const stopSearch=ui.AsyncSearchPicker(root.querySelector(".search"),{search:async (q,signal)=>["Baylight","Echo Fair","Soul"].filter(t=>t.toLowerCase().includes(q.toLowerCase())),label:title=>title,onSelect:title=>console.log(title)}) // Call stopSearch() before dispose().`,
  ],
  entity: [
    '<span data-ply-entity><span data-ply-avatar="Sam Reid" aria-hidden="true"></span><span class="ply-entity-text"><span>Sam Reid</span><small>Chicago</small></span></span>',
  ],
  "navigation-rail": [
    '<nav data-ply-rail aria-label="Sections"><button class="ply-btn" data-destination="team" aria-current="page">Team</button><button class="ply-btn" data-destination="draft">Draft</button></nav>',
    'root.addEventListener("ply:navigate",event=>console.log(event.detail))',
  ],
  "selection-board": [
    '<div data-ply-board><section data-selection-group>Projected points <output></output><label class="ply-selection-option"><input type="checkbox" value="sam" data-amount="10.8">Sam Reid</label></section></div>',
    'root.addEventListener("ply:selection",event=>console.log(event.detail))',
  ],
  "scroll-area": [
    '<div data-ply-scroll role="region" aria-label="History" style="max-height:130px">' +
      Array.from({ length: 12 }, (_, i) => "<p>Entry " + (i + 1) + "</p>").join(
        "",
      ) +
      "</div>",
  ],
  "shared-layout": [
    '<button class="ply-btn">Reverse</button><div><p data-ply-layout="a">First</p><p data-ply-layout="b">Second</p></div>',
    `const list=root.querySelector("div"), group=ui.LayoutGroup(list);root.querySelector("button").onclick=()=>group.update(()=>list.append(list.firstElementChild)) // Call group.dispose() on teardown.`,
  ],
};
