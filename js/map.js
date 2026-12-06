// World map for the Community page: where members live now.
// Countries with members are shaded; a bubble on each shows how many.
// Shapes come from assets/world-map.json (made by tools/make-world-map.mjs).
import { COUNTRIES } from "./data.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const key = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z]/g, "");

// Common ways people type a country -> the name used on the map.
const ALIASES = {
  turkey: "Türkiye", turkiye: "Türkiye", istanbul: "Türkiye", ankara: "Türkiye",
  usa: "United States", us: "United States", unitedstatesofamerica: "United States", america: "United States",
  uk: "United Kingdom", england: "United Kingdom", scotland: "United Kingdom", wales: "United Kingdom", greatbritain: "United Kingdom", britain: "United Kingdom",
  ivorycoast: "Côte d'Ivoire", thegambia: "Gambia", drc: "DR Congo", democraticrepublicofthecongo: "DR Congo", drcongo: "DR Congo",
  uae: "United Arab Emirates", dubai: "United Arab Emirates", holland: "Netherlands", thenetherlands: "Netherlands",
  russianfederation: "Russia", czechrepublic: "Czechia", korea: "South Korea", republicofkorea: "South Korea",
  salone: "Sierra Leone", freetown: "Sierra Leone", sl: "Sierra Leone", kktc: "Northern Cyprus", trnc: "Northern Cyprus",
  guineaconakry: "Guinea", guineabissau: "Guinea-Bissau", ksa: "Saudi Arabia", kingdomofsaudiarabia: "Saudi Arabia",
  swaziland: "Eswatini", caboverde: "Cape Verde", bosnia: "Bosnia and Herzegovina", macedonia: "North Macedonia",
};
let index = null;
function buildIndex(names) {
  index = new Map();
  [...COUNTRIES, ...names].forEach((n) => index.set(key(n), n));
  Object.entries(ALIASES).forEach(([k, v]) => index.set(k, v));
}
export function canonCountry(name) {
  if (!index) buildIndex([]);
  const k = key(name);
  return index.get(k) || String(name || "").trim();
}
// Merges spelling variants ("Turkey", "türkiye") into one entry.
export function mergeCountries(list) {
  const m = new Map();
  (list || []).forEach(({ label, count }) => { const n = canonCountry(label); if (n) m.set(n, (m.get(n) || 0) + count); });
  return [...m.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

let mapData = null;
const loadMap = () => (mapData ||= fetch("assets/world-map.json").then((r) => { if (!r.ok) throw new Error("map " + r.status); return r.json(); }));

// Five shades, lightest to strongest. The colours live in css/styles.css (--map-s0 … --map-s4) so they follow light/dark mode.
const SHADES = 5;

export async function renderWorldMap(card, rawList) {
  card.innerHTML = `<div class="map-head"><div><h3>Where our members are today</h3><p class="sub">Current country of residence · tap a country or a bubble</p></div></div><div class="skel" style="height:340px;border-radius:18px"></div>`;
  let M;
  try { M = await loadMap(); } catch (e) { console.error(e); card.remove(); return; }
  buildIndex(Object.keys(M.centres));
  const list = mergeCountries(rawList);
  const counts = new Map(list.map((d) => [d.label, d.count]));
  const total = list.reduce((a, d) => a + d.count, 0) || 1;
  const max = list[0]?.count || 1;
  const shade = (c) => "s" + Math.min(SHADES - 1, Math.floor((Math.log(c) / Math.log(max + 1)) * SHADES));
  const onMap = list.filter((d) => M.centres[d.label]);
  const pct = (c) => Math.round((c / total) * 100);
  const regions = { World: [0, 0, M.w, M.h], ...M.regions };

  card.innerHTML = `
    <div class="map-head">
      <div><h3>Where our members are today</h3><p class="sub">Current country of residence · tap a country or a bubble</p></div>
      <div class="map-kpi"><b>${list.length}</b><span>${list.length === 1 ? "country" : "countries"}</span></div>
    </div>
    <div class="map-tabs" role="tablist">${Object.keys(regions).map((r, i) => `<button type="button" class="${i ? "" : "on"}" data-region="${esc(r)}">${esc(r)}</button>`).join("")}</div>
    <div class="map-layout">
      <div class="map-stage">
        <svg class="world" viewBox="0 0 ${M.w} ${M.h}" role="img" aria-label="World map of where FTG-SL members live">
          <g class="lands">${M.countries.map((c) => { const n = counts.get(c.n); return `<path d="${c.d}" data-n="${esc(c.n)}" class="${n ? `has ${shade(n)}` : ""}"/>`; }).join("")}</g>
          <g class="bubbles">${onMap.map((d) => { const [x, y] = M.centres[d.label]; const top = d === list[0];
            return `<g class="bubble ${top ? "top" : ""}" data-n="${esc(d.label)}" transform="translate(${x} ${y})">${top ? `<circle class="ring" r="1"/>` : ""}<circle class="dot" r="1"/><text dy=".35em">${d.count}</text></g>`; }).join("")}</g>
        </svg>
        <div class="map-tip" role="status"></div>
        <div class="map-legend"><span>Fewer</span>${Array.from({ length: SHADES }, (_, i) => `<i class="s${i}"></i>`).join("")}<span>More members</span></div>
      </div>
      <ol class="map-list">${list.slice(0, 8).map((d, i) => `
        <li><button type="button" data-n="${esc(d.label)}"><span class="rank">${i + 1}</span><span class="nm">${esc(d.label)}</span><span class="ct">${d.count}</span>
        <span class="bar"><span style="width:${((d.count / max) * 100).toFixed(1)}%"></span></span></button></li>`).join("")}
        ${list.length > 8 ? `<li class="more">+ ${list.length - 8} more ${list.length - 8 === 1 ? "country" : "countries"}</li>` : ""}
      </ol>
    </div>`;

  const svg = card.querySelector("svg"), tip = card.querySelector(".map-tip"), stage = card.querySelector(".map-stage");
  const A = M.w / M.h;
  let view = [0, 0, M.w, M.h], raf = 0;

  function apply() {
    svg.setAttribute("viewBox", view.map((v) => v.toFixed(2)).join(" "));
    const zoom = M.w / view[2], f = Math.pow(zoom, -0.82); // bubbles grow only slightly on screen when zoomed in
    card.querySelectorAll(".bubble").forEach((g) => {
      const c = counts.get(g.dataset.n), r = (4.5 + 17 * Math.sqrt(c / max)) * f;
      g.querySelector(".dot").setAttribute("r", r.toFixed(2));
      const ring = g.querySelector(".ring"); if (ring) ring.setAttribute("r", r.toFixed(2));
      const t = g.querySelector("text"), digits = String(c).length;
      t.style.fontSize = (r * (digits > 2 ? 0.62 : 0.9)).toFixed(2) + "px";
      t.style.display = r * zoom > 7 ? "" : "none"; // only when big enough on screen
    });
  }
  function fit([x, y, w, h], pad = 0.08) {
    w *= 1 + pad * 2; h *= 1 + pad * 2; x -= (w / (1 + pad * 2)) * pad; y -= (h / (1 + pad * 2)) * pad;
    if (w / h > A) { const nh = w / A; y -= (nh - h) / 2; h = nh; } else { const nw = h * A; x -= (nw - w) / 2; w = nw; }
    return [x, y, w, h];
  }
  function animateTo(target) {
    cancelAnimationFrame(raf);
    const from = view.slice(), t0 = performance.now();
    const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const step = (t) => {
      const k = reduce ? 1 : Math.min(1, (t - t0) / 700), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      view = from.map((v, i) => v + (target[i] - v) * e); apply();
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }
  const setTab = (name) => card.querySelectorAll(".map-tabs button").forEach((b) => b.classList.toggle("on", b.dataset.region === name));
  function focusCountry(n) {
    const c = M.centres[n]; if (!c) return;
    setTab("");
    animateTo(fit([c[0] - 45, c[1] - 25, 90, 50], 0));
    highlight(n);
  }
  function highlight(n) {
    card.querySelectorAll(".lands path.sel, .bubble.sel, .map-list button.sel").forEach((x) => x.classList.remove("sel"));
    if (!n) return;
    card.querySelectorAll(`[data-n="${CSS.escape(n)}"]`).forEach((x) => x.classList.add("sel"));
  }
  function showTip(n, ev) {
    const c = counts.get(n) || 0;
    tip.innerHTML = `<b>${esc(n)}</b><span>${c ? `${c} ${c === 1 ? "member" : "members"} · ${pct(c)}%` : "No members yet"}</span>`;
    const r = stage.getBoundingClientRect();
    let x = ev.clientX - r.left, y = ev.clientY - r.top;
    tip.classList.add("show");
    const tw = tip.offsetWidth;
    x = Math.max(tw / 2 + 6, Math.min(r.width - tw / 2 - 6, x));
    tip.style.left = x + "px"; tip.style.top = Math.max(8, y - 14) + "px";
    highlight(n);
  }
  const hideTip = () => { tip.classList.remove("show"); highlight(null); };

  svg.addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; const t = e.target.closest("[data-n]"); t ? showTip(t.dataset.n, e) : hideTip(); });
  svg.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") hideTip(); });
  svg.addEventListener("click", (e) => { const t = e.target.closest("[data-n]"); t ? showTip(t.dataset.n, e) : hideTip(); });
  card.querySelector(".map-tabs").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    setTab(b.dataset.region); hideTip(); animateTo(fit(regions[b.dataset.region], b.dataset.region === "World" ? 0 : 0.08));
  });
  card.querySelector(".map-list").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-n]"); if (!b) return;
    hideTip(); focusCountry(b.dataset.n);
    stage.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
  apply();
  // Open on the region where most members are, so small countries like Sierra Leone are visible.
  const home = Object.entries(M.regions).find(([, [x, y, w, h]]) => { const c = M.centres[list[0]?.label]; return c && c[0] >= x && c[0] <= x + w && c[1] >= y && c[1] <= y + h; });
  const inside = (b) => onMap.filter((d) => { const [cx, cy] = M.centres[d.label]; return cx >= b[0] && cx <= b[0] + b[2] && cy >= b[1] && cy <= b[1] + b[3]; }).reduce((a, d) => a + d.count, 0);
  if (home && inside(M.regions[home[0]]) / total >= 0.85) { setTab(home[0]); view = fit(M.regions[home[0]]); apply(); }
}
