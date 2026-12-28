// Uses the same compiled React examples as the catalog's source panels.
const labDialog = document.getElementById("playground");
import exampleApps from "./examples/apps/manifest.json";
const catalog = entries.map((el) => ({
  id: el.id,
  name: el.querySelector("h3").textContent,
  note: el.querySelector(".note").textContent,
  group: el.dataset.group,
  terms: el.dataset.tags,
  source: el.querySelector(".source code").textContent,
}));
for (const app of exampleApps)
  catalog.push({
    id: "app-" + app.id,
    name: app.name,
    terms: app.category,
    note: app.description,
    source: "",
    group: "Apps",
    app: app.id,
  });
import { useLayoutEffect as labEffect, useRef as labRef } from "react";
const devices = {
  Phone: [390, 844],
  Landscape: [844, 390],
  Tablet: [768, 1024],
  Desktop: [1280, 900],
  "Keyboard space": [390, 383],
};
function AppPreview({ device, appUrl, item, width, version }) {
  const stage = labRef(null);
  const frame = labRef(null);
  labEffect(() => {
    const el = stage.current,
      preview = frame.current;
    const dimensions = devices[device];
    if (!dimensions) return;
    const [w, h] = dimensions;
    function measure() {
      const scale = Math.min(
        1,
        el.clientWidth / (w + 2),
        el.clientHeight / (h + 2),
      );
      preview.style.transform = "translate(-50%,-50%) scale(" + scale + ")";
    }
    measure();
    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(measure);
    observer?.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", measure);
      preview.style.removeProperty("transform");
    };
  }, [device, version, item.id]);
  return (
    <div ref={stage} className="lab-device" data-fixed={!!devices[device]}>
      <iframe
        ref={frame}
        className="lab-app"
        key={item.id + version}
        src={appUrl}
        title={item.name}
        data-width={width}
        style={
          devices[device]
            ? { width: devices[device][0], height: devices[device][1] }
            : undefined
        }
      />
    </div>
  );
}
function Playground() {
  labEffect(() => {
    labDialog.querySelector(".lab-top .ply-dismiss")?.focus();
    labDialog
      .querySelector(".lab-options [aria-current]")
      ?.scrollIntoView({ block: "center" });
  }, []);
  const initial = new URL(location.href).searchParams.get("component");
  const [item, pick] = useState(
    catalog.find((x) => x.id === initial) ||
      catalog.find((x) => x.id === "motion-list"),
  );
  const [query, searchFor] = useState("");
  const [size, resize] = useState("M");
  const [scheme, recolor] = useState(
    page.dataset.theme === "dark" ? "Dark" : "Light",
  );
  const [width, fit] = useState("Fluid");
  const [device, simulate] = useState("Fit window");
  const [move, enable] = useState(page.dataset.motion !== "off");
  const [runtime, setRuntime] = useState("React"),
    [strategy, setStrategy] = useState("Auto");
  const portable = item.app === "cinema" || item.app === "gridiron";
  const html = portable && runtime === "HTML";
  const [version, reset] = useState(0);
  const [code, showCode] = useState(false);
  const [copied, confirmCopy] = useState("Copy");
  const matches = catalog.filter((x) =>
    (x.name + " " + x.terms + " " + x.note)
      .toLowerCase()
      .includes(query.toLowerCase().trim()),
  );
  const Sample = components[item.id];
  function select(x) {
    pick(x);
    if (x.app) showCode(false);
    confirmCopy("Copy");
    const url = new URL(location.href);
    url.searchParams.set("component", x.id);
    history.replaceState(null, "", url);
    document.querySelector(".lab-scroll")?.scrollTo(0, 0);
  }
  const density = { S: "sm", M: "md", L: "lg" }[size];
  const motion = move ? "on" : "off";
  const appUrl =
    (html
      ? "examples/apps/" + item.app + ".html?app="
      : "examples/apps/index.html?app=") +
    item.app +
    "&motion=" +
    motion +
    "&size=" +
    density +
    (item.app === "cinema" && strategy !== "Auto"
      ? "&fit=" + strategy.toLowerCase()
      : "");
  const theme = scheme.toLowerCase();
  const source =
    item.source.replace(
      "export default function Example()",
      "function Example()",
    ) +
    `\nexport default function Preview() {\n  return (\n    <UI.Ply size="${density}" theme="${theme}" motion="${motion}">\n      <Example />\n    </UI.Ply>\n  )\n}`;
  async function copy() {
    try {
      await navigator.clipboard.writeText(source);
      confirmCopy("Copied");
    } catch {
      getSelection().selectAllChildren(
        document.querySelector(".lab-source code"),
      );
      confirmCopy("Select & copy");
    }
    setTimeout(() => confirmCopy("Copy"), 1500);
  }
  return (
    <>
      <div className="lab-top">
        <strong>
          Ply UI <span>/</span> Playground
        </strong>
        <UI.Button kind="quiet" size="sm" onClick={() => reset((v) => v + 1)}>
          Reset
        </UI.Button>
        {item.app ? (
          <a className="ply-btn" href={appUrl} data-ply-size="sm">
            Open app
          </a>
        ) : (
          <UI.Button
            size="sm"
            aria-pressed={code}
            onClick={() => showCode(!code)}
          >
            {code ? "Preview" : "Code"}
          </UI.Button>
        )}
        <UI.DialogClose onClick={closeLab} />
      </div>
      <div className="lab-index">
        <input
          className="ply-input"
          type="search"
          placeholder={"Search " + catalog.length + " recipes"}
          aria-label="Search recipes"
          value={query}
          onChange={(e) => searchFor(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && matches.length) select(matches[0]);
          }}
        />
        <div className="lab-options">
          {matches.map((x, i) => (
            <div key={x.id}>
              {x.group !== matches[i - 1]?.group && <small>{x.group}</small>}
              <button
                type="button"
                aria-current={item === x ? "true" : undefined}
                onClick={() => select(x)}
              >
                {x.name}
              </button>
            </div>
          ))}
          {!matches.length && <p role="status">No matching recipes</p>}
        </div>
      </div>
      <div className="lab-body">
        <div className="lab-settings">
          <select
            className="ply-input lab-picker"
            aria-label="Recipe"
            value={item.id}
            onChange={(e) =>
              select(catalog.find((x) => x.id === e.target.value))
            }
          >
            {catalog.map((x) => (
              <option value={x.id} key={x.id}>
                {x.name}
              </option>
            ))}
          </select>
          <UI.RadioGroup
            segmented
            size="sm"
            label="Control size"
            value={size}
            onChange={resize}
            options={["S", "M", "L"]}
          />
          {!item.app && (
            <UI.RadioGroup
              segmented
              size="sm"
              label="Preview theme"
              value={scheme}
              onChange={recolor}
              options={["Light", "Dark"]}
            />
          )}
          <UI.RadioGroup
            segmented
            size="sm"
            label="Container width"
            value={width}
            onChange={(value) => {
              fit(value);
              simulate("Fit window");
            }}
            options={["Fluid", "360px"]}
          />
          {item.app && (
            <select
              className="ply-input lab-device-picker"
              aria-label="Preview viewport"
              value={device}
              onChange={(e) => {
                simulate(e.target.value);
                fit("Fluid");
              }}
            >
              <option>Fit window</option>
              {Object.entries(devices).map(([name, [w, h]]) => (
                <option value={name} key={name}>
                  {name === "Keyboard space" ? "Keyboard" : name} · {w}×{h}
                </option>
              ))}
            </select>
          )}
          {portable && (
            <UI.RadioGroup
              segmented
              size="sm"
              label="Runtime"
              value={runtime}
              onChange={setRuntime}
              options={["React", "HTML"]}
            />
          )}
          {item.app === "cinema" && (
            <select
              className="ply-input"
              aria-label="Grid strategy"
              value={strategy}
              onChange={(e) => setStrategy(e.target.value)}
            >
              {["Auto", "Uniform", "Balanced", "Fill", "Featured"].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          )}
          <UI.Switch
            label="Motion"
            size="sm"
            checked={move}
            disabled={page.dataset.motion === "off"}
            onChange={(e) => enable(e.target.checked)}
          />
        </div>
        <div className="lab-scroll" data-app={item.app}>
          <div className="lab-info">
            <strong>{item.name}</strong>
            <div>
              {html
                ? item.app === "cinema"
                  ? "Plain HTML · Shuffle picks, set a mood and save movies."
                  : "Plain HTML · Compare mock trade packages and filter the selection."
                : item.note}
            </div>
          </div>
          {item.app ? (
            <AppPreview
              device={device}
              item={item}
              version={version}
              appUrl={appUrl}
              width={width}
            />
          ) : (
            <div className="lab-frame" hidden={code} data-width={width}>
              <UI.Ply size={density} theme={theme} motion={motion}>
                <div className="lab-sample" key={item.id + version}>
                  <Sample />
                </div>
              </UI.Ply>
            </div>
          )}
          {code && (
            <div className="lab-source">
              <div className="lab-top">
                <strong>React · TSX</strong>
                <UI.Button size="sm" onClick={copy}>
                  {copied}
                </UI.Button>
              </div>
              <pre tabIndex={0}>
                <code>{source}</code>
              </pre>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
let labRoot;
function cleanupLab() {
  labRoot?.unmount();
  labRoot = undefined;
  if (location.hash === "#playground") {
    const url = new URL(location.href);
    url.searchParams.delete("component");
    url.hash = "";
    history.replaceState(null, "", url);
  }
}
function closeLab() {
  if (labDialog.close) labDialog.close();
  else {
    labDialog.removeAttribute("open");
    cleanupLab();
  }
}
function syncLab() {
  if (location.hash !== "#playground") {
    if (labDialog.open) closeLab();
    return;
  }
  if (labRoot) return;
  if (labDialog.showModal) labDialog.showModal();
  else labDialog.setAttribute("open", "");
  labRoot = createRoot(document.getElementById("lab"));
  labRoot.render(<Playground />);
}
ui.bindScrim(labDialog, closeLab);
labDialog.addEventListener("close", cleanupLab);
window.addEventListener("hashchange", syncLab);
syncLab();
