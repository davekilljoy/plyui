// Original panoramic illustration. The same seeded ridgelines render on every device.
function landscape() {
  let seed = 219;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function ridge(
    base: number,
    amp: number,
    slope: number,
    ink: string,
    trees: number,
    phase: number,
  ) {
    const y = (x: number) =>
      Math.round(
        base +
          amp * Math.sin(x / 135 + phase) +
          7 * Math.sin(x / 40 + phase) +
          slope * (x - 750),
      );
    let path = "M0 245";
    for (let x = 0; x <= 1200; x += 3)
      path += "L" + x + " " + (y(x) + Math.round(rand() * 4));
    let woods = "";
    if (trees)
      for (let x = 0; x < 1210; x += trees / 9 + (rand() * trees) / 5) {
        const h = trees * (0.16 + rand() ** 2);
        woods +=
          '<use href="#fir" transform="translate(' +
          Math.round(x) +
          " " +
          (y(x) + 5) +
          ") scale(" +
          (h / 100).toFixed(2) +
          ')"/>';
      }
    return (
      '<g fill="' + ink + '"><path d="' + path + 'V245Z"/>' + woods + "</g>"
    );
  }
  const art = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="240" viewBox="0 0 1200 240">
<defs>
 <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#71afaa"/><stop offset=".56" stop-color="#f3dea6"/><stop offset="1" stop-color="#f39a67"/></linearGradient>
 <linearGradient id="shade"><stop stop-color="#092e2a"/><stop offset=".26" stop-color="#092e2a" stop-opacity=".95"/><stop offset=".66" stop-color="#092e2a" stop-opacity="0"/></linearGradient>
 <path id="fir" d="M-1 0v-10l-19 2 8-8-5 1 9-12-9 4 9-14-6 3 8-14-6 3 7-13-5 3 6-15-4 2 6-15-3 3 6-20 4 21-2-2 5 16-4-3 6 15-5-2 8 15-6-4 8 14-5-2 8 12-8-3 11 14-18-3v12Z"/>
 <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".74" numOctaves="3" stitchTiles="stitch"/></filter>
</defs>
<path fill="url(#sky)" d="M0 0H1200V240H0z"/>
<circle cx="967" cy="98" r="61" fill="#fff0b6"/>
<path fill="#fff4cd" opacity=".48" d="M560 51l100-4 30-6 52 5 104 2-112 3zm366 28 144-7 64 6zm-192 6 110-3 84 4z"/>
${ridge(110, 12, 0.013, "#85aaa1", 0, 3)}
<path fill="#478483" d="M395 172 637 102 692 98 736 78 766 71 800 53 822 52 837 41 864 63 880 67 917 90 936 94 1015 138Z"/>
<path fill="#b8d1b8" d="m837 41 27 22 16 4 37 23-44-14 11 12-41-31 16 24-21-17-30 32 13-29-54 31 31-28-62 8 64-25 22-1Z"/>
<path fill="#fff1cf" d="m837 41 27 22-23-12 5 10-12-8-19 13 7-9-50 14 28-18 22-1Z"/>
${ridge(144, 20, -0.085, "#48867a", 6, 1)}
${ridge(164, 27, 0.075, "#276960", 12, 2.4)}
${ridge(181, 28, -0.13, "#174e47", 21, 0.9)}
${ridge(218, 50, 0.075, "#103f38", 35, 3)}
${ridge(265, 46, -0.24, "#0b3531", 44, 5.2)}
<g fill="#092e2a"><use href="#fir" transform="translate(1138 219) scale(1.6)"/><use href="#fir" transform="translate(1178 222) scale(2.3)"/><use href="#fir" transform="translate(1094 232) scale(1.1)"/><use href="#fir" transform="translate(616 236) scale(1.54)"/></g>
<path fill="#193e37" d="M640 40q9-1 13 3 6-7 17-7-10 3-17 11-5-5-13-7m38-13q6 0 9 2 4-4 12-5-7 3-12 8zM710 50q5-1 9 2 3-4 9-4l-9 7z"/>
<path fill="url(#shade)" d="M0 0H1200V240H0z"/>
<path filter="url(#grain)" opacity=".14" d="M0 0H1200V240H0z"/>
</svg>`;
  return "url('data:image/svg+xml," + encodeURIComponent(art) + "')";
}
export const landscapeUrl = landscape();
