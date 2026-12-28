export * from "./core.js";
export * from "./dom.js";
export { LayoutGroup } from "./reflow.js";
import { mountExperience } from "./dom.js";
export * from "./extended.js";
import { core } from "./core.js";
import { extended } from "./extended.js";
/** Mount once on a stable container. Dispose before unmounting or replacing children. */
export function mount(root: ParentNode = document) {
  const a = core(root),
    b = extended(root),
    c = mountExperience(root);
  return () => {
    c();
    b();
    a();
  };
}
export type {ProfileOptions} from "./chart-core.js";
export { RadarChart, Meter, ProfileChart } from "./chart-dom.js";
