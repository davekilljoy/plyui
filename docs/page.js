const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const page = document.body,
  search = $(".search input"),
  mobile = $(".mobile");
const entries = all("article"),
  links = all("nav a");
function menu(open) {
  page.classList.toggle("menu", open);
  $(".wrap").inert = open;
  mobile.setAttribute("aria-expanded", String(open));
}
mobile.onclick = () => {
  menu(!page.classList.contains("menu"));
  if (
    page.classList.contains("menu") &&
    !matchMedia("(pointer:coarse)").matches
  )
    search.focus();
};
function filter() {
  const q = search.value.trim().toLowerCase();
  let found = 0;
  for (const a of entries) {
    a.hidden = !(
      a.dataset.tags +
      " " +
      a.querySelector("h3").textContent +
      " " +
      a.querySelector(".note").textContent
    )
      .toLowerCase()
      .includes(q);
    $('nav a[href="#' + a.id + '"]').hidden = a.hidden;
    if (a.hidden) a.querySelectorAll("audio").forEach((track) => track.pause());
    if (a.hidden)
      a.querySelectorAll("[data-mic]").forEach((b) => {
        if (
          b.getAttribute("aria-pressed") === "true" ||
          b.textContent === "Cancel"
        )
          b.click();
      });
    if (!a.hidden) found++;
  }
  all(".group").forEach(
    (g) => (g.hidden = !g.querySelector("a:not([hidden])")),
  );
  all(".section").forEach((s) => (s.hidden = !!q));
  $("#coverage").hidden = !!q;
  $("#experiences").hidden = !!q;
  const apps = all(".app-links a");
  for (const link of apps)
    link.hidden = !(
      link.textContent +
      " " +
      link.dataset.name +
      " app examples"
    )
      .toLowerCase()
      .includes(q);
  $("#apps").hidden = apps.every((link) => link.hidden);
  if (!$("#apps").hidden) found++;
  $("#none").hidden = !!found;
}
search.oninput = () => {
  filter();
  window.scrollTo(0, 0);
};
search.onkeydown = (e) => {
  if (e.key === "Enter") {
    const hits = all("nav .group a:not([hidden])");
    const query = search.value.trim().toLowerCase();
    (
      hits.find(
        (link) =>
          link.hash === "#" + query ||
          link.textContent.trim().toLowerCase() === query,
      ) ?? hits[0]
    )?.click();
  }
};
for (const a of all("nav a,.brand"))
  a.onclick = () => {
    menu(false);
    search.value = "";
    filter();
    const target = $(a.hash);
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
  };
document.addEventListener("keydown", (e) => {
  if ($("dialog[open]")) return;
  if (e.key === "Escape") {
    search.value = "";
    filter();
    if (page.classList.contains("menu")) {
      menu(false);
      mobile.focus();
    }
  }
  if (
    e.key === "/" &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    !e.target.matches("input,select,textarea,[contenteditable]")
  ) {
    e.preventDefault();
    if (mobile.offsetWidth) menu(true);
    search.focus();
  }
});
document.addEventListener("click", (e) => {
  if (page.classList.contains("menu") && !e.target.closest("aside,.mobile"))
    menu(false);
});
matchMedia("(max-width:945px)").addEventListener("change", () => menu(false));
const theme = $("#theme");
function paint(value) {
  page.classList.add("retheme");
  page.dataset.theme = value;
  theme.setAttribute("aria-pressed", String(value === "dark"));
  void page.offsetHeight;
  page.classList.remove("retheme");
}
try {
  paint(localStorage.getItem("ply-theme") || "light");
} catch {
  paint("light");
}
theme.onclick = () => {
  paint(page.dataset.theme === "dark" ? "light" : "dark");
  try {
    localStorage.setItem("ply-theme", page.dataset.theme);
  } catch {}
};
let preferMotion = true;
const motion = $("#motion"),
  reduced = matchMedia("(prefers-reduced-motion: reduce)");
function setMotion() {
  motion.disabled = reduced.matches;
  motion.checked = preferMotion && !motion.disabled;
  page.dataset.motion = motion.checked ? "on" : "off";
  all("#apps a,#experiences a.ply-btn").forEach((a) => {
    const url = new URL(a.href);
    if (motion.checked) url.searchParams.delete("motion");
    else url.searchParams.set("motion", "off");
    a.href = url.href;
  });
}
setMotion();
motion.onchange = () => {
  preferMotion = motion.checked;
  setMotion();
};
reduced.onchange = setMotion;
for (const a of entries) {
  const toggle = a.querySelector(".code-toggle"),
    source = a.querySelector(".source"),
    copy = a.querySelector(".copy");
  toggle.onclick = () => {
    if (source.hidden) {
      a.querySelectorAll("[data-mic]").forEach((b) => {
        if (
          b.getAttribute("aria-pressed") === "true" ||
          b.textContent === "Cancel"
        )
          b.click();
      });
      a.querySelector("audio")?.pause();
    }
    source.hidden = !source.hidden;
    toggle.setAttribute("aria-expanded", String(!source.hidden));
    toggle.querySelector("span").textContent = source.hidden
      ? "Code"
      : "Preview";
    toggle.setAttribute(
      "aria-label",
      "View " +
        a.querySelector("h3").textContent +
        " " +
        (source.hidden ? "code" : "preview"),
    );
    a.querySelector(".sample").hidden = !source.hidden;
    preview(
      a,
      !source.hidden &&
        source.querySelector(".lang").getAttribute("aria-pressed") === "true",
    );
  };
  source.querySelectorAll(".lang").forEach(
    (button, index) =>
      (button.onclick = () => {
        preview(a, index === 0);
        source
          .querySelectorAll(".lang")
          .forEach((b, i) =>
            b.setAttribute("aria-pressed", String(i === index)),
          );
        source
          .querySelectorAll("code")
          .forEach((code, i) => (code.hidden = i !== index));
      }),
  );
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(
        source.querySelector("code:not([hidden])").textContent,
      );
      copy.textContent = "Copied";
    } catch {
      getSelection().selectAllChildren(
        source.querySelector("code:not([hidden])"),
      );
      copy.textContent = "Select & copy";
    }
    setTimeout(() => (copy.textContent = "Copy"), 1800);
  };
}
let last = "";
function update() {
  const passed = entries.filter(
    (a) => !a.hidden && a.getBoundingClientRect().top <= 100,
  );
  const row = passed.at(-1);
  const current =
    (row &&
      passed.find(
        (a) => a.offsetTop === row.offsetTop && "#" + a.id === location.hash,
      )) ||
    row;
  const hash =
    !$("#coverage").hidden &&
    scrollY > 30 &&
    scrollY + innerHeight >= document.documentElement.scrollHeight - 2
      ? "#coverage"
      : scrollY < 30
        ? "#top"
        : current
          ? "#" + current.id
          : location.hash || "#top";
  if (last === hash) return;
  last = hash;
  for (const link of links) {
    if (link.hash === hash) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}
window.addEventListener("scroll", update, { passive: true });
update();
