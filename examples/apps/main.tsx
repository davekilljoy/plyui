import { createRoot } from "react-dom/client";
import { Ply } from "@davekilljoy/plyui/react";
import "@davekilljoy/plyui/styles.css";
import "./base.css";
import Music from "./Music";
import Calendar from "./Calendar";
import Resort from "./Resort";
import Cinema from "./Cinema";
import Gridiron from "./Gridiron";
import Football from "./Football";
import Harness from "./Harness";
import Cellar from "./Cellar";
import Mealtable from "./Mealtable";
import apps from "./manifest.json";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
const query = new URLSearchParams(location.search);
const i = apps.findIndex((a) => a.id === query.get("app"));
const app = apps[i];
const views: Record<string, () => React.JSX.Element> = {
  music: Music,
  calendar: Calendar,
  resort: Resort,
  cinema: Cinema,
  gridiron: Gridiron,
  football: Football,
  harness: Harness,
  mealtable: Mealtable,
  cellar: Cellar,
};
const App = app ? views[app.id] : Gallery;
document.title =
  (app ? app.name + " · " + app.category : "App examples") + " · Ply UI";
function Gallery() {
  return (
    <main className="gallery">
      <a className="line" href="../../index.html#apps">
        <ArrowLeft /> Ply UI
      </a>
      <h1>App examples</h1>
      <p>
        {apps.length} responsive front ends built with Ply. Data stays in this
        session. Bookings, scores and agent runs are simulated.
      </p>
      {apps.map((a) => (
        <section key={a.id} id={a.id}>
          <div className="line">
            <h2>
              {a.name} <span>{a.category}</span>
            </h2>
            <a
              className="ply-btn"
              data-kind="solid"
              href={
                "?app=" +
                a.id +
                (query.get("motion") === "off" ? "&motion=off" : "")
              }
            >
              Open app <ArrowUpRight />
            </a>
          </div>
          <p>{a.description}</p>
          <div className="pair">
            {["desktop", "phone"].map((v) => {
              const url = "shots/" + a.id + "-" + v + ".png";
              return (
                <a key={v} href={url}>
                  <img
                    alt={a.name + " " + v + " screenshot"}
                    src={url}
                    width={v === "desktop" ? 1440 : 390}
                    height={v === "desktop" ? 900 : 844}
                  />
                </a>
              );
            })}
          </div>
        </section>
      ))}
      <a href="licenses.txt">Font and icon licenses</a> ·{" "}
      <a href="credits.txt">Image credits</a>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(
  <Ply
    size={
      query.get("size") === "lg"
        ? "lg"
        : query.get("size") === "sm"
          ? "sm"
          : "md"
    }
    theme={app?.theme === "dark" ? "dark" : "light"}
    motion={query.get("motion") === "off" ? "off" : "on"}
  >
    <App />
  </Ply>,
);
