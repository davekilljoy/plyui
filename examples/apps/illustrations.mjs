// Reproducible local artwork. No downloads or image services.
import {mkdirSync,writeFileSync} from 'node:fs';
const assets = new URL('assets/',import.meta.url);
for (const path of ['cinema/','players/']) mkdirSync(new URL(path,assets),{recursive:true});
const palette=[
 ['#142841','#37828f','#c3e7c0','#f4c95b'],['#1e2543','#2159ac','#70d2e3','#ffd299'],
 ['#54264a','#bd4140','#ff8046','#f8d48c'],['#172535','#375e5c','#85ada4','#f6ad68'],
 ['#291c48','#4a3f85','#c98dcb','#ffdbbe'],['#552635','#b25555','#eb938b','#fff5ba']
];
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join("");
const circle=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
const rect=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>';
function save(name,w,h,body){
 writeFileSync(new URL(name+'.svg',assets),'<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+body+'</svg>');
}
const films=['robot','luca','coco','dragon','wall','inside','totoro','nemo','flow','rat','zoo','toy'];
films.forEach((name,n)=>{
 const [dark,mid,sky,gold]=palette[n%6];
 const x=n<6?160:345, y=170+n%3*38;
 const arcs=seq(3,i=>'<circle fill="none" stroke="'+gold+'" stroke-width="2" cx="'+x+'" cy="'+y+'" r="'+(130+i*18)+'"/>');
 const lights=seq(38,i=>circle((i*173+n*61)%500,(i*i*61+23)%440,1+i%3,gold));
 const hills=seq(5,i=>{
  const h=340+i*72;
  const pts=seq(9,k=>(k*65)+','+Math.round(h+Math.sin((k+n+i)*.84)*67)+' ');
  return '<polygon points="0,750 '+pts+'500,750" fill="'+[sky,mid,dark,mid,dark][i]+'"/>';
 });
 const emblem=seq(7,i=>'<path d="M245 180 Q270 175 292 171 Q279 203 245 180" transform="rotate('+(i*360/7)+' 245 180)" fill="'+dark+'"/>');
 save('cinema/'+name,500,750,rect(0,0,500,750,mid)+lights+arcs+circle(x,y,112,gold)+
  (n%2?circle(x+38,y-38,94,mid):'<g transform="translate('+(x-245)+' '+(y-180)+')">'+emblem+'</g>')+hills);
});
['dive','bloom','migration','awake','spaces'].forEach((name,n)=>{
 const [a,b,c,d]=palette[(n+1)%6];
 const rings=seq(24,k=>'<circle cx="'+(110+18*k)+'" cy="'+(300+Math.round(93*Math.sin(k*.16+n)))+'" r="'+(42+k*4)+'" fill="'+(k%2?a:b)+'" stroke="'+(k%3?c:d)+'" stroke-width="3"/>');
 save(name,640,640,rect(0,0,640,640,a)+circle(320,320,238,b)+'<g transform="rotate('+(28*n-47)+' 320 320)">'+rings+'</g>'+circle(95,95,28,d));
});
for(const id of [0,1,2,4,5,8,10]){
 const [d,m,s,g]=palette[id%6];
 const x=250+id*65;
 save(id,1200,800,rect(0,0,1200,800,s)+circle(x,218,128,g)+
  '<path d="M0 500 Q230 108 462 330 T1200 321 V670 H0" fill="'+d+'"/>'+rect(0,435,1200,365,m)+
  seq(22,i=>rect(x-50-i*5+Math.sin(i*3)*30,438+11*i,112+i*10,5,g))+
  '<path fill="'+d+'" d="M0 510 Q230 760 770 701 T1200 607 V800 H0"/>'+
  '<path fill="#fff5e4" d="M865 297 L865 498 H752 Z M878 331 V498 H956 Z M744 508 H975 L926 544 H786Z"/>');
}
['linguine','salmon','soup','tacos','pesto','pizza','salad'].forEach((name,n)=>{
 const pasta=seq(18,i=>'<ellipse cx="400" cy="307" rx="'+(48+i*4)+'" ry="'+(130+i*3)+'" fill="none" stroke="'+(i%2?'#ffdfa0':'#e09f52')+'" stroke-width="8" transform="rotate('+(i*33)+' 400 307)"/>');
 const garnish=seq(35,i=>{
   const angle=i*2.4,rad=Math.sqrt(i)*31, x=400+rad*Math.cos(angle),y=307+rad*Math.sin(angle);
   return '<ellipse cx="'+x+'" cy="'+y+'" rx="'+(14+i%5)+'" ry="'+(8+i%2*13)+'" transform="rotate('+(i*113)+' '+x+' '+y+')" fill="'+['#436248','#f4ca80','#ba4832','#fff5da','#75a158'][i%5]+'"/>';
 });
 save(name,800,610,rect(0,0,800,610,['#dfc8a7','#758689','#bf8967'][n%3])+circle(412,320,277,'#342a252b')+circle(400,307,277,'#fffbee')+circle(400,307,212,['#d99239','#e87752','#af4e2f','#d39461','#6a853c','#d26636','#87ab60'][n])+(n%4===0?pasta:'')+garnish);
});
for(let i=0;i<32;i++){
 const [a,b,c,d]=palette[i%6];
 save('players/'+i,180,180,circle(90,90,90,a)+circle(90,90,78,b)+'<path fill="'+c+'" d="M90 27 L146 47 V91 Q146 132 90 158 Q34 132 34 91 V47Z"/><text text-anchor="middle" x="90" y="116" fill="'+a+'" font-size="69" font-family="sans-serif" font-weight="bold">'+(i+1)+'</text>');
}
save("harbour",550,640,'<path fill="#92491c" stroke="#e5bc7d" stroke-width="5" d="M220 60H330V192Q404 231 404 263V595H146V263Q146 231 220 192Z"/>'+rect(212,32,126,78,"#edba76")+rect(157,310,236,205,"#f4e4c2")+circle(275,376,39,"#193448")+'<text x="275" y="471" text-anchor="middle" font-family="serif" font-size="32" fill="#193448">Harbour 16</text>');
