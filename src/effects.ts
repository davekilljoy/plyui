/** One lazily allocated WebGL2 surface. It paints only while an interaction runs.
 * The DOM always owns the final state, including when graphics are unavailable. */
export type Transition = "ripple" | "dissolve" | "flute" | "prism";
export type Flourish = "glint" | "pulse" | "spark" | "silk";
const modes = [
  "ripple",
  "dissolve",
  "flute",
  "prism",
  "glint",
  "pulse",
  "spark",
  "silk",
] as const;
const vertex = `#version 300 es
out vec2 uv;
void main(){
 vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
 uv=vec2(p.x,1.-p.y);
 gl_Position=vec4(p*2.-1.,0.,1.);
}`;
const fragment = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 result;
uniform float t,aspect,ink;
uniform int mode;
uniform vec2 origin;
uniform sampler2D beforeTex,afterTex;
float hash(vec2 p){
 vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
void main(){
 vec2 s=vec2(aspect,1.);
 vec2 q=(uv-origin)*s;
 float d=length(q);
 float radius=length(max(origin,1.-origin)*s);
 float e=t*t*(3.-2.*t);
 float env=sin(t*3.14159265);
 float a=uv.x+.14*(uv.y-.5);
 if(mode>=4){
  float light=0.;
  if(mode==4){
   float band=abs(a-mix(-.28,1.28,t));
   light=.22*exp(-band*band*52.)+.18*exp(-band*band*680.);
  }else if(mode==5){
   float r=d/radius-(1.-pow(1.-t,2.))*.98;
   light=.35*exp(-r*r*64.)+.26*exp(-r*r*1200.);
  }else if(mode==6){
   for(int i=0;i<18;i++){
    float seed=float(i)+1.;
    float theta=seed*2.39996;
    vec2 p=vec2(cos(theta),sin(theta))*(.15+.55*hash(vec2(seed,7.)))*(1.-pow(1.-t,3.));
    p.y+=.17*t*t;
    vec2 v=abs(q-p);
    light+=.8*(1.-smoothstep(.002,.025,length(v)))+.38*exp(-60.*(min(v.x,v.y)*5.+max(v.x,v.y)));
   }
  }else{
   float center=.5+.29*sin(uv.x*5.-t*6.)+.1*sin(uv.x*12.+t*5.);
   float wave=uv.y-center;
   light=.24*exp(-wave*wave*8.)+.14*exp(-abs(wave)*8.)*pow(.5+.5*cos(105.*wave),4.);
  }
  vec3 warm=mix(vec3(1.,.68,.32),vec3(1.,.98,.9),smoothstep(.0,.45,light));
  result=vec4(mix(warm,vec3(.57,.19,.03),ink),min(light*env,.66));return;
 }
 vec2 p=uv, b=uv;
 float m=e,edge=0.;
 if(mode==0){
  float r=d/radius-mix(-.16,1.17,e);
  float wave=sin(r*39.)*exp(-r*r*60.)*env;
  vec2 n=q/max(d,.0001)/s;
  p+=n*.062*wave; b-=n*.041*wave;
  m=1.-smoothstep(-.105,.105,r);edge=.095*exp(-r*r*750.);
 }else if(mode==1){
  vec2 cells=floor(uv*s*94.);
  float field=.43*uv.x+.32*noise(uv*s*4.)+.15*noise(uv*s*15.)+.10*hash(cells);
  float r=field-mix(-.1,1.1,t);
  m=1.-smoothstep(-.04,.04,r);edge=.22*exp(-r*r*1700.);
 }else if(mode==2){
  float strip=uv.x*aspect*14.;
  float r=a-mix(-.45,1.45,e);
  float k=exp(-r*r*10.)*env;
  float lens=fract(strip)-.5;
  p.x+=k*lens*.14/aspect;b.x-=k*lens*.10/aspect;
  p.y+=k*.035*sin(strip*3.14159);
  m=1.-smoothstep(-.15,.15,r+.06*lens);
  edge=.21*pow(abs(lens)*2.,4.)*k;
 }else{
  float r=a+.12*sin(5.*uv.y+t*4.)-mix(-.5,1.5,e);
  float k=exp(-r*r*11.)*env;
  p.x+=.15*k; b.x-=.12*k;
  m=1.-smoothstep(-.18,.18,r);
  vec2 shift=vec2(.034*k,0.);
  vec3 rgb=mix(texture(beforeTex,p).rgb,texture(afterTex,b).rgb,m);
  rgb.r=mix(texture(beforeTex,p+shift).r,texture(afterTex,b+shift).r,m);
  rgb.b=mix(texture(beforeTex,p-shift).b,texture(afterTex,b-shift).b,m);
  result=vec4(rgb,1.);return;
 }
 result=mix(texture(beforeTex,p),texture(afterTex,b),m)+vec4(vec3(edge*env),0.);
}`;
function createRenderer() {
  const canvas = document.createElement("canvas");
  canvas.className = "ply-fx-layer";
  canvas.setAttribute("aria-hidden", "true");
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    depth: false,
    powerPreference: "low-power",
    premultipliedAlpha: false,
    preserveDrawingBuffer: true,
  });
  if (!gl) return null;
  const program = gl.createProgram()!;
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(kind)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const time = uniform("t"),
    contrast = uniform("ink"),
    ratio = uniform("aspect"),
    mode = uniform("mode"),
    origin = uniform("origin");
  const textures = ["beforeTex", "afterTex"].map((name, i) => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, axis, gl.CLAMP_TO_EDGE);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      1,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      null,
    );
    gl.uniform1i(uniform(name), i);
    return texture;
  });
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    if (active) {
      active.host.dataset.renderer = "css";
      active.stop();
    }
    renderer = null;
  });
  canvas.addEventListener("webglcontextrestored", () => {
    renderer = undefined;
  });
  function setup(
    w: number,
    h: number,
    index: number,
    x: number,
    y: number,
    images: HTMLCanvasElement[],
    darkTheme: boolean,
  ) {
    if (gl!.isContextLost()) throw Error("Context lost");
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl!.viewport(0, 0, w, h);
    gl!.uniform1i(mode, index);
    gl!.uniform1f(ratio, w / h);
    gl!.uniform2f(origin, x, y);
    gl!.uniform1f(contrast, darkTheme ? 1 : 0);
    images.forEach((image, i) => {
      gl!.activeTexture(gl!.TEXTURE0 + i);
      gl!.bindTexture(gl!.TEXTURE_2D, textures[i]);
      gl!.texImage2D(
        gl!.TEXTURE_2D,
        0,
        gl!.RGBA,
        gl!.RGBA,
        gl!.UNSIGNED_BYTE,
        image,
      );
    });
  }
  function draw(t: number) {
    gl!.uniform1f(time, t);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
  }
  return { canvas, setup, draw };
}
let renderer: ReturnType<typeof createRenderer> | undefined;
let active: { host: HTMLElement; stop: () => void } | undefined;
function enabled(host: HTMLElement) {
  return (
    host.isConnected &&
    !host.closest("[data-motion=off]") &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches &&
    !document.hidden
  );
}
function frame(
  source: HTMLImageElement | HTMLCanvasElement,
  w: number,
  h: number,
) {
  const out = document.createElement("canvas");
  out.width = w;
  out.height = h;
  const ctx = out.getContext("2d")!;
  const sw =
    source instanceof HTMLImageElement ? source.naturalWidth : source.width;
  const sh =
    source instanceof HTMLImageElement ? source.naturalHeight : source.height;
  if (!sw || !sh) throw Error("Image unavailable");
  const scale = Math.max(w / sw, h / sh);
  ctx.drawImage(
    source,
    (w - sw * scale) / 2,
    (h - sh * scale) / 2,
    sw * scale,
    sh * scale,
  );
  return out;
}
const fades = new WeakMap<HTMLElement, Animation>();
function fade(el: HTMLElement, opacity: number, duration: number) {
  const last = fades.get(el);
  const from = last ? Number(getComputedStyle(el).opacity) : opacity;
  last?.cancel();
  const animation = el.animate([{ opacity: from }, { opacity: 1 }], {
    duration,
    easing: "ease-out",
  });
  fades.set(el, animation);
  animation.onfinish = animation.oncancel = () => {
    if (fades.get(el) === animation) fades.delete(el);
  };
}
export function stopEffects(host: HTMLElement) {
  fades.get(host)?.cancel();
  if (active?.host === host) active.stop();
}
function run(
  host: HTMLElement,
  kind: Transition | Flourish,
  x: number,
  y: number,
  images: HTMLImageElement[] = [],
) {
  if (!enabled(host)) {
    stopEffects(host);
    return false;
  }
  const box = host.getBoundingClientRect();
  if (!box.width || !box.height) return false;
  const index = modes.indexOf(kind);
  if (index < 0 || index < 4 !== (images.length === 2)) return false;
  try {
    if (renderer === undefined) renderer = createRenderer();
    const gpu = renderer;
    if (!gpu) return false;
    const scale = Math.min(
      devicePixelRatio || 1,
      2,
      1280 / box.width,
      800 / box.height,
      Math.sqrt(480000 / (box.width * box.height)),
    );
    const w = Math.max(1, Math.round(box.width * scale)),
      h = Math.max(1, Math.round(box.height * scale));
    const textures = images.map((img, i) =>
      frame(i === 0 && active?.host === host ? gpu.canvas : img, w, h),
    );
    active?.stop();
    gpu.setup(
      w,
      h,
      index,
      x,
      y,
      textures,
      getComputedStyle(host).colorScheme === "dark",
    );
    let id = 0;
    const start = performance.now();
    const duration = index < 4 ? 650 : index === 7 ? 780 : 435;
    const stop = () => {
      cancelAnimationFrame(id);
      gpu.canvas.remove();
      document.removeEventListener("visibilitychange", stop);
      active = undefined;
    };
    const tick = (now: number) => {
      const t = Math.max(0, (now - start) / duration);
      if (t >= 1 || !enabled(host) || !host.getClientRects().length) {
        stop();
        return;
      }
      gpu.draw(t);
      id = requestAnimationFrame(tick);
    };
    active = { host, stop };
    host.append(gpu.canvas);
    host.dataset.renderer = "webgl2";
    document.addEventListener("visibilitychange", stop);
    tick(start);
    return true;
  } catch {
    stopEffects(host);
    return false;
  }
}
/** Pointer coordinates are fractions of the element bounds. */
export function flourish(
  host: HTMLElement,
  kind: Flourish = "glint",
  x = 0.5,
  y = 0.5,
) {
  if (!run(host, kind, x, y) && enabled(host)) {
    host.dataset.renderer = "css";
    if (typeof host.animate === "function") fade(host, 0.76, 155);
  }
}
/** Two or more object-fit:cover images. The next image becomes authoritative immediately. */
export function reveal(
  host: HTMLElement,
  index: number,
  kind: Transition = "ripple",
  x = 0.5,
  y = 0.5,
) {
  const images = [...host.querySelectorAll<HTMLImageElement>(":scope > img")];
  const from = images.find((im) => !im.hidden),
    to = images[index];
  if (!to || to === from) return;
  const played = from && run(host, kind, x, y, [from, to]);
  for (const im of images) im.hidden = im !== to;
  if (!played) {
    stopEffects(host);
    host.dataset.renderer = "css";
    if (enabled(host) && typeof to.animate === "function") fade(to, 0.35, 175);
  }
}
