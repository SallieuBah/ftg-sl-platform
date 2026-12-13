import "./polyfills.js";
import { renderWorldMap, mergeCountries, canonCountry } from "./map.js";
import { CONFIG } from "./config.js";
import {
  UNIVERSITIES, TURKISH_CITIES, COUNTRIES, SL_DISTRICTS, LEVELS, STUDY_STATUS, FUNDING, STOP_REASONS,
  CURRENT_STATUS, SECTORS, TURKISH_LEVELS, SUPPORT_AREAS, HIGH_SCHOOL_TYPES, isHighSchool, labelOf,
} from "./data.js";

// "Bachelor's (Lisans) · Civil Engineering" — leaves out an empty field/type.
const progTitle = (s) => [labelOf(LEVELS, s.level), s.field].filter(Boolean).join(" · ");
import * as store from "./store.js";

/* ═══════════════════════ Utilities ═══════════════════════ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const THIS_YEAR = new Date().getFullYear();
const range = (a, b) => Array.from({ length: Math.abs(b - a) + 1 }, (_, i) => (a <= b ? a + i : a - i));
const fold = (s) => String(s || "").toLocaleLowerCase("tr").replace(/ı/g, "i").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const norm = (s) => fold(s).replace(/universitesi/g, "university");
const initials = (n) => String(n || "?").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
const PALETTE = ["#1f3f82", "#d8394f", "#4caa48", "#e7a83a", "#2a54a5", "#7a4fb5"];
const colorFor = (s) => PALETTE[[...String(s)].reduce((a, c) => a + c.charCodeAt(0), 0) % PALETTE.length];
const fmtDate = (d) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

const I = {
  arrow: '<svg class="arrow" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  back: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 18l-6-6 6-6"/></svg>',
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-7 8-7s8 3 8 7"/></svg>',
  cap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5M22 9v6"/></svg>',
  globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/></svg>',
  heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l8.8 8.8 8.8-8.8a5.5 5.5 0 0 0 0-7.8z"/></svg>',
  users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6M16 4a4 4 0 0 1 0 8M22 21c0-3-2-5-4-5.5"/></svg>',
  brief: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2M2 13h20"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>',
  map: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
  download: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 10l5 5 5-5M4 21h16"/></svg>',
  x: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  trash: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15"/></svg>',
  plus: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5 10 17.5 19 7.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  save: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5 10 17.5 19 7.5"/></svg>',
};

function toast(msg, type = "") {
  const t = $("#toast");
  t.textContent = msg;
  t.className = `toast show ${type}`;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => (t.className = "toast"), 3600);
}

function askConfirm(message, okLabel = "Confirm") {
  return new Promise((resolve) => {
    const box = document.createElement("div");
    box.innerHTML = `<div class="overlay" style="z-index:90"></div>
      <div class="confirm-box" role="alertdialog" aria-modal="true"><p>${esc(message)}</p>
      <div class="confirm-actions"><button class="btn btn-ghost btn-sm" data-a="0">Cancel</button><button class="btn btn-danger btn-sm" data-a="1">${esc(okLabel)}</button></div></div>`;
    document.body.append(box);
    box.querySelector('[data-a="0"]').focus();
    const done = (v) => { box.remove(); document.removeEventListener("keydown", onKey, true); resolve(v); };
    const onKey = (e) => { if (e.key === "Escape") { e.stopPropagation(); done(false); } };
    document.addEventListener("keydown", onKey, true);
    box.addEventListener("click", (e) => { const b = e.target.closest("[data-a]"); if (b) done(b.dataset.a === "1"); else if (e.target.classList.contains("overlay")) done(false); });
  });
}

function confetti() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const c = $("#confetti"), ctx = c.getContext("2d");
  const W = (c.width = innerWidth * devicePixelRatio), H = (c.height = innerHeight * devicePixelRatio);
  const colors = ["#d8394f", "#4caa48", "#2a54a5", "#e7a83a", "#1f3f82"];
  const parts = Array.from({ length: 170 }, () => ({
    x: W / 2 + (Math.random() - 0.5) * W * 0.3, y: H * 0.35, vx: (Math.random() - 0.5) * 26 * devicePixelRatio,
    vy: (-Math.random() * 22 - 6) * devicePixelRatio, s: (5 + Math.random() * 7) * devicePixelRatio, r: Math.random() * 6,
    vr: (Math.random() - 0.5) * 0.3, c: colors[(Math.random() * colors.length) | 0],
  }));
  const t0 = performance.now();
  (function frame(t) {
    ctx.clearRect(0, 0, W, H);
    for (const p of parts) {
      p.vy += 0.6 * devicePixelRatio; p.vx *= 0.985; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore();
    }
    if (t - t0 < 3500) requestAnimationFrame(frame); else ctx.clearRect(0, 0, W, H);
  })(t0);
}

function countUp(root = document) {
  $$("[data-count]", root).forEach((el) => {
    const target = Number(el.dataset.count) || 0;
    const t0 = performance.now(), dur = 1300;
    const tick = (t) => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(target * e).toLocaleString();
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

let revealObs;
function reveal(root = document) {
  revealObs ??= new IntersectionObserver((ents) => ents.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); animateCharts(e.target); revealObs.unobserve(e.target); }
  }), { threshold: 0.12 });
  $$(".reveal", root).forEach((el) => revealObs.observe(el));
}
function animateCharts(root) {
  requestAnimationFrame(() => {
    $$("[data-w]", root).forEach((el) => (el.style.width = el.dataset.w + "%"));
    $$("[data-h]", root).forEach((el) => (el.style.height = el.dataset.h + "%"));
  });
}

/* ═══════════════════════ Charts ═══════════════════════ */
function bars(list, { cls = "", fmt = (x) => x } = {}) {
  if (!list?.length) return `<div class="empty">No data yet</div>`;
  const max = Math.max(...list.map((d) => d.count));
  return `<div class="bars ${cls}">${list.map((d) => `
    <div class="bar-row" title="${esc(fmt(d.label))}: ${d.count}">
      <span class="name">${esc(fmt(d.label))}</span>
      <span class="track"><span class="fill" data-w="${((d.count / max) * 100).toFixed(1)}"></span></span>
      <span class="val">${d.count}</span>
    </div>`).join("")}</div>`;
}
function columns(list) {
  if (!list?.length) return `<div class="empty">No graduations recorded yet</div>`;
  const ys = list.map((d) => Number(d.label)).filter(Boolean);
  const min = Math.min(...ys), max = Math.max(...ys);
  const map = new Map(list.map((d) => [Number(d.label), d.count]));
  const all = range(min, max).map((y) => ({ y, c: map.get(y) || 0 }));
  const peak = Math.max(...all.map((d) => d.c));
  const step = all.length > 16 ? Math.ceil(all.length / 10) : 1;
  return `<div class="columns">${all.map((d) => `<div class="col" title="${d.y}: ${d.c}"><span class="b" data-h="${((d.c / peak) * 100).toFixed(1)}"><span class="v">${d.c}</span></span></div>`).join("")}</div>
    <div class="col-labels">${all.map((d, i) => `<span>${i % step === 0 ? "’" + String(d.y).slice(2) : ""}</span>`).join("")}</div>`;
}
function donut(segments, centerLabel) {
  const real = segments.reduce((a, s) => a + s.value, 0), total = real || 1;
  let acc = 0;
  const stops = segments.map((s) => { const a = (acc / total) * 360; acc += s.value; return `${s.color} ${a}deg ${(acc / total) * 360}deg`; }).join(",");
  return `<div class="donut-wrap"><div class="donut" style="background:conic-gradient(${stops})"><div class="center"><div><b>${real}</b><small>${esc(centerLabel)}</small></div></div></div>
    <div class="legend">${segments.map((s) => `<div><i style="background:${s.color}"></i>${esc(s.label)}<b>${s.value}</b></div>`).join("")}</div></div>`;
}

/* ═══════════════════════ Router ═══════════════════════ */
const routes = { home: viewHome, register: (el) => viewRegister(el), update: viewUpdate, community: viewCommunity, about: viewAbout, admin: viewAdmin };
const view = $("#view");

function route() {
  const name = (location.hash.replace(/^#\/?/, "").split(/[/?]/)[0]) || "home";
  if (name === "view") return; // skip-link target, not a page
  const fn = routes[name] || viewHome;
  editing = null;
  $$("#links a").forEach((a) => a.classList.toggle("active", a.dataset.route === name));
  $("#links").classList.remove("open");
  $("#burger").setAttribute("aria-expanded", "false");
  window.scrollTo({ top: 0, behavior: "instant" });
  view.innerHTML = demoBanner();
  const page = document.createElement("div");
  view.append(page);
  fn(page);
  reveal(page);
}
function demoBanner() {
  return store.IS_DEMO ? `<div class="banner-demo">Demo mode: submissions are stored in this browser only, with sample records. <a href="#about">Connect a database</a> to go live.</div>` : "";
}

/* ═══════════════════════ Home ═══════════════════════ */
function viewHome(el) {
  el.innerHTML = `
  <section class="hero">
    <div class="wrap hero-grid">
      <div>
        <span class="eyebrow"><span class="dot"></span>Official graduate registry · FTG-SL</span>
        <h1>Every journey through Türkiye, <em>counted & connected.</em></h1>
        <p class="lead">Did you study in Türkiye? Tell us where you studied, when you finished, and where life has taken you since. Together we build the most complete picture of Sierra Leone's Türkiye-educated community.</p>
        <div class="hero-cta">
          <a href="#register" class="btn btn-primary">Register your journey ${I.arrow}</a>
          <a href="#community" class="btn btn-ghost">Explore the community</a>
        </div>
        <div class="hero-trust">
          <div class="avatars">${["AK", "FS", "IB", "MC", "+"].map((x, i) => `<span style="background:${PALETTE[i]}">${x}</span>`).join("")}</div>
          <span id="trust-line">Join Sierra Leone's Türkiye graduates. Takes about 4 minutes.</span>
        </div>
      </div>
      <div class="emblem-stage" aria-hidden="true">
        <div class="ring"></div><div class="ring r2"></div>
        <div class="emblem-card"><img src="assets/emblem.png" alt="" /></div>
        <div class="chip-float c1"><span class="ic green">${I.cap}</span><span><b id="chip-grad">—</b>graduates</span></div>
        <div class="chip-float c2"><span class="ic red">${I.map}</span><span><b id="chip-cities">—</b>Turkish cities</span></div>
        <div class="chip-float c3"><span class="ic blue">${I.globe}</span><span><b id="chip-countries">—</b>countries today</span></div>
      </div>
    </div>
  </section>

  <div class="wrap stats-strip reveal">
    <div class="stats-grid" id="home-stats">
      ${["Registered members", "Graduated", "Universities", "Countries today"].map((l) => `<div class="stat"><div class="num skel" style="height:44px;width:90px"></div><div class="lbl">${l}</div></div>`).join("")}
    </div>
  </div>

  <section class="block">
    <div class="wrap">
      <div class="section-head reveal"><span class="kicker">How it works</span><h2>Three steps. Four minutes.</h2><p>A simple, guided form that saves your progress as you go — finish whenever you're ready.</p></div>
      <div class="steps">
        ${[
          ["red", I.user, "Tell us about you", "Your name and contacts, so the foundation can stay in touch with you."],
          ["blue", I.cap, "Your studies in Türkiye", "University, city, programme, and when you graduated or stopped. Add as many degrees as you completed."],
          ["green", I.globe, "Where you are now", "Your country, city and career today. This helps us map our community's impact."],
        ].map(([c, ic, t, d], i) => `<div class="step-card reveal" style="transition-delay:${i * 90}ms"><span class="n">0${i + 1}</span><div class="ic ${c}">${ic}</div><h3>${t}</h3><p>${d}</p></div>`).join("")}
      </div>
    </div>
  </section>

  <section class="block" style="padding-top:0">
    <div class="wrap why">
      <div class="reveal">
        <span class="section-head" style="margin:0;text-align:left"><span class="kicker">Why register</span></span>
        <h2>A stronger network for every Türkiye graduate.</h2>
        <p class="muted">The data you share stays with the foundation and is used to build programmes, partnerships and opportunities for our members.</p>
        <div class="why-list">
          ${[
            ["blue", I.users, "Find your people", "Reconnect with classmates and alumni from your university and city."],
            ["green", I.brief, "Unlock opportunities", "Jobs, scholarships and partnerships shared first with registered members."],
            ["red", I.heart, "Guide the next generation", "Mentor students preparing to go to Türkiye."],
            ["gold", I.shield, "Private by design", "Your personal details are never published. Only anonymous totals are shown."],
          ].map(([c, ic, t, d]) => `<div class="why-item"><span class="ic ${c}">${ic}</span><div><h4>${t}</h4><p>${d}</p></div></div>`).join("")}
        </div>
      </div>
      <div class="mini-dash reveal" id="home-mini">
        <h3 style="font-size:1.05rem">Where our members studied</h3>
        <p class="sub muted" style="font-size:.88rem">Top Turkish cities, live from the registry</p>
        <div class="skel" style="height:260px"></div>
      </div>
    </div>
  </section>

  <section class="block" style="padding-top:20px">
    <div class="wrap">
      <div class="cta-band reveal">
        <h2>Studied in Türkiye? Be counted.</h2>
        <p>Whether you graduated, are still studying, or left early, your story matters to the foundation.</p>
        <a href="#register" class="btn btn-primary">Start registration ${I.arrow}</a>
      </div>
    </div>
  </section>`;

  store.getStats().then((s) => {
    $("#home-stats").innerHTML = [
      [s.total, "Registered members"], [s.graduated, "Graduated"], [s.universities, "Universities"], [s.countries, "Countries today"],
    ].map(([n, l]) => `<div class="stat"><div class="num" data-count="${n}">0</div><div class="lbl">${l}</div></div>`).join("");
    countUp($("#home-stats"));
    $("#chip-grad").textContent = s.graduated.toLocaleString();
    $("#chip-cities").textContent = s.cities;
    $("#chip-countries").textContent = s.countries;
    $("#trust-line").innerHTML = s.total ? `<b>${s.total.toLocaleString()} ${s.total === 1 ? "graduate has" : "graduates have"}</b> already registered. Takes about 4 minutes.` : "<b>Be the first to register!</b> It takes about 4 minutes.";
    const mini = $("#home-mini");
    mini.querySelector(".skel").outerHTML = bars(s.byCity.slice(0, 7));
    if (mini.classList.contains("in")) animateCharts(mini);
  }).catch((e) => { console.error(e); $("#home-stats").innerHTML = `<div class="stat" style="grid-column:1/-1"><div class="lbl">Statistics are unavailable right now.</div></div>`; });
}

/* ═══════════════════════ Community ═══════════════════════ */
function viewCommunity(el) {
  el.innerHTML = `
  <div class="page-hero wrap"><span class="section-head"><span class="kicker">Community insights</span></span>
    <h1>Our community, by the numbers</h1>
    <p>Live, anonymous statistics from everyone who has registered. No names or contact details are ever shown here.</p></div>
  <div class="wrap" id="comm"><div class="grid-2">${'<div class="card skel" style="height:320px"></div>'.repeat(4)}</div></div>`;

  store.getStats().then((s) => {
    const occColors = { employed: "#2a54a5", public: "#1f3f82", self: "#e7a83a", studying: "#4caa48", seeking: "#d8394f", other: "#9aa5bd" };
    $("#comm").innerHTML = `
    <div class="stats-grid reveal" style="margin-bottom:28px">
      ${[[s.total, "Registered members"], [s.graduated, "Graduated"], [s.studying, "Still studying"], [s.cities, "Turkish cities"]].map(([n, l]) => `<div class="stat"><div class="num" data-count="${n}">0</div><div class="lbl">${l}</div></div>`).join("")}
    </div>
    ${s.total > 0 && (s.mapCountries || s.byCountry)?.length ? `<div class="card map-card reveal" id="map-card"></div>` : ""}
    ${s.total === 0 ? `<div class="card empty reveal"><h3 style="justify-content:center">No registrations yet</h3><p>Be the first to put your journey on the map.</p><a href="#register" class="btn btn-primary">Register now ${I.arrow}</a></div>` : `
    <div class="grid-2">
      <div class="card reveal span-2"><h3><span class="ic blue" style="width:34px;height:34px;border-radius:10px;display:grid;place-items:center">${I.cap}</span>Graduates by year</h3><p class="sub">Number of members graduating each year (hover a bar)</p>${columns(s.byYear)}</div>
      <div class="card reveal"><h3>Top Turkish cities</h3><p class="sub">Where members studied</p>${bars(s.byCity)}</div>
      <div class="card reveal"><h3>Top universities</h3><p class="sub">Members per university (high schools not included)</p>${bars(s.byUniversity, { cls: "green" })}</div>
      <div class="card reveal"><h3>What members do today</h3><p class="sub">Current occupation</p>${donut(s.byOccupation.map((d) => ({ label: labelOf(CURRENT_STATUS, d.label), value: d.count, color: occColors[d.label] || "#9aa5bd" })), "members")}</div>
      <div class="card reveal"><h3>Study outcomes</h3><p class="sub">Members with at least one programme in each state</p>${donut([
        { label: "Graduated", value: s.graduated, color: "#4caa48" }, { label: "Still studying", value: s.studying, color: "#2a54a5" }, { label: "Discontinued", value: s.discontinued, color: "#d8394f" },
      ], "outcomes")}</div>
      <div class="card reveal"><h3>Where members live now</h3><p class="sub">Current country of residence</p>${bars(mergeCountries(s.mapCountries || s.byCountry).slice(0, 10), { cls: "red" })}</div>
      <div class="card reveal"><h3>Levels of study</h3><p class="sub">Programmes completed or attended</p>${bars(s.byLevel, { fmt: (k) => labelOf(LEVELS, k) })}</div>
      ${s.bySector?.length ? `<div class="card reveal span-2"><h3>Sectors our professionals work in</h3><p class="sub">Employed, self-employed and public service members</p>${bars(s.bySector, { cls: "green" })}</div>` : ""}
    </div>
    <div class="cta-band reveal" style="margin-top:40px"><h2>Not on the map yet?</h2><p>Add your journey and help us build a stronger network.</p><a href="#register" class="btn btn-primary">Register now ${I.arrow}</a></div>`}`;
    countUp($("#comm"));
    reveal($("#comm"));
    if ($("#map-card")) renderWorldMap($("#map-card"), s.mapCountries || s.byCountry);
  }).catch((e) => { console.error(e); $("#comm").innerHTML = `<div class="card empty">Statistics are unavailable right now. Please try again later.</div>`; });
}

/* ═══════════════════════ About ═══════════════════════ */
function viewAbout(el) {
  el.innerHTML = `
  <div class="page-hero wrap"><span class="section-head"><span class="kicker">About FTG-SL</span></span><h1>One foundation. Thousands of stories.</h1>
    <p>The Foundation of Türkiye Graduates in Sierra Leone brings together every Sierra Leonean who studied in Türkiye.</p></div>
  <article class="prose reveal">
    <h2>Our mission</h2>
    <p>Over many years, Sierra Leoneans have travelled to Türkiye for university education, many through Türkiye Bursları and other scholarships. When they return or move on, their records are scattered. FTG-SL exists to bring this community together, so that we can support each other, support the next generation of students, and contribute to national development.</p>
    <h2>What we collect & why</h2>
    <ul>
      <li><b>Contact details</b>: so the foundation can reach you about events, opportunities and programmes.</li>
      <li><b>Your studies in Türkiye</b>: university, city, programme, start year, and when you graduated or stopped, so we know our community's academic footprint.</li>
      <li><b>Where you are now</b>: country, occupation and sector, so we can understand our collective impact and build partnerships.</li>
    </ul>
    <h2>Your privacy</h2>
    <p>Your personal information is only visible to authorised FTG-SL administrators. The public <a href="#community">community page</a> shows <b>only anonymous totals</b>. We will never sell your data or publish your contact details. To update your record, go to <a href="#update">Update my details</a> and enter your email and reference code. To delete your record, contact the FTG-SL team with your reference code.</p>
    ${store.IS_DEMO ? `<h2>For the site owner: going live</h2><p>This copy is running in <b>demo mode</b>. Registrations are saved only in this browser. To collect real registrations from everyone, create a free Supabase project, run <code>supabase/schema.sql</code>, and put your project URL and anon key in <code>js/config.js</code>. Full steps are in <code>README.md</code>.</p>` : ""}
    <p style="margin-top:2em"><a href="#register" class="btn btn-primary">Register your journey ${I.arrow}</a></p>
  </article>`;
}

/* ═══════════════════════ Register wizard ═══════════════════════ */
const DRAFT_KEY = "ftg.draft.v1";
const STEPS = [
  { t: "About you", d: "Personal & contact details" },
  { t: "Studies in Türkiye", d: "Universities & programmes" },
  { t: "Where you are now", d: "Location & career" },
  { t: "Community", d: "Get involved & consent" },
  { t: "Review", d: "Check & submit" },
];
const blankStudy = () => ({ university: "", city: "", level: "", field: "", language: "", scholarship: "", start_year: "", status: "", end_year: "", stop_reason: "" });
const blankForm = () => ({
  full_name: "", gender: "", birth_year: "", email: "", phone: "", home_district: "",
  studies: [blankStudy()], turkish_level: "",
  current_country: "", current_city: "", current_status: "", organization: "", job_title: "", sector: "", linkedin: "",
  support_areas: [], story: "", consent: false, website: "",
});
let form, step = 0;
let editing = null; // { email, code } while a graduate is updating their own record

function loadDraft() {
  try { const d = JSON.parse(localStorage.getItem(DRAFT_KEY)); if (d?.form) { return d; } } catch {}
  return null;
}
let saveT;
function saveDraft() {
  if (editing) return; // edits are not drafts
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ form, step }));
    const a = $("#autosave"); if (a) { a.innerHTML = `${I.save} Progress saved on this device`; }
  }, 300);
}

// Turns a saved record into form values (numbers and nulls become strings).
function recordToForm(rec) {
  const str = (v) => (v === null || v === undefined ? "" : String(v));
  const f = blankForm();
  Object.keys(f).forEach((k) => { if (k !== "studies" && k !== "support_areas" && k !== "consent" && k in rec) f[k] = str(rec[k]); });
  f.support_areas = Array.isArray(rec.support_areas) ? rec.support_areas.slice() : [];
  f.studies = (rec.studies || []).map((s) => { const b = blankStudy(); Object.keys(b).forEach((k) => (b[k] = str(s[k]))); return b; });
  if (!f.studies.length) f.studies = [blankStudy()];
  f.consent = true;
  return f;
}

function viewRegister(el, loaded) {
  const d = loaded ? null : loadDraft();
  form = loaded ? recordToForm(loaded) : { ...blankForm(), ...(d?.form || {}) };
  if (!form.studies?.length) form.studies = [blankStudy()];
  step = loaded ? 0 : Math.min(d?.step || 0, STEPS.length - 1);
  el.innerHTML = `
  <div class="wrap reg-shell">
    <aside class="reg-aside">
      ${editing
        ? `<h2>Update your details</h2>
      <p>You are editing the record <b>${esc(loaded.reference_code || editing.code)}</b>. Change anything that is new, then press <b>Save changes</b> on the last step.</p>`
        : `<h2>Register your journey</h2>
      <p>Thank you for being part of the FTG-SL community. It takes about 4 minutes.</p>`}
      <ol class="reg-steps" id="reg-steps"></ol>
      <div class="autosave" id="autosave">${editing ? "Nothing changes until you save" : d ? `${I.save} Draft restored from this device` : "Your progress is saved automatically"}</div>
      ${editing ? "" : `<div class="reg-update"><p>Already registered?</p><a href="#update">Update my details ${I.arrow}</a></div>`}
    </aside>
    <div class="reg-main">
      <div class="progress"><div id="prog"></div></div>
      <div id="pane"></div>
      <div class="wizard-nav">
        <button class="btn btn-ghost" id="prev">${I.back} Back</button>
        <button class="btn btn-primary" id="next">Continue ${I.arrow}</button>
      </div>
    </div>
  </div>`;
  $("#prev").onclick = () => go(step - 1);
  $("#next").onclick = () => (step === STEPS.length - 1 ? submit() : go(step + 1));
  $("#reg-steps").onclick = (e) => { const li = e.target.closest("li.done"); if (li) go(Number(li.dataset.i)); };
  bindPane($("#pane")); // delegated listeners, attached once per visit
  renderStep();
}

function go(n) {
  if (n > step) {
    for (let i = step; i < n; i++) if (!validate(i)) { if (i !== step) { step = i; renderStep(); validate(i); } return; }
  }
  step = Math.max(0, Math.min(STEPS.length - 1, n));
  saveDraft();
  renderStep();
  $(".reg-main").scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderStep() {
  $("#reg-steps").innerHTML = STEPS.map((s, i) => `<li data-i="${i}" class="${i < step ? "done" : i === step ? "current" : ""}"><span class="bullet">${i < step ? "✓" : i + 1}</span><span><strong>${s.t}</strong><small>${s.d}</small></span></li>`).join("");
  $("#prog").style.width = `${((step + 1) / STEPS.length) * 100}%`;
  $("#prev").style.visibility = step === 0 ? "hidden" : "visible";
  $("#next").innerHTML = step === STEPS.length - 1 ? (editing ? `Save changes ${I.arrow}` : `Submit registration ${I.arrow}`) : `Continue ${I.arrow}`;
  $("#next").className = step === STEPS.length - 1 ? "btn btn-green" : "btn btn-primary";
  const pane = $("#pane");
  pane.innerHTML = `<div class="step-pane">${[stepAbout, stepStudies, stepNow, stepCommunity, stepReview][step]()}</div>`;
  $$(".combo", pane).forEach(setupCombo);
}

/* ---------- field helpers ---------- */
const opt = (v, label, cur) => `<option value="${esc(v)}" ${String(cur) === String(v) ? "selected" : ""}>${esc(label)}</option>`;
const options = (list, cur, ph = "Select…") => `<option value="">${ph}</option>` + list.map((x) => (Array.isArray(x) ? opt(x[0], x[1], cur) : opt(x, x, cur))).join("");
function field(key, label, inner, { req, hint, full, err } = {}) {
  return `<div class="field ${full ? "full" : ""}" data-f="${key}"><label for="f-${key}">${label}${req ? ' <span class="req">*</span>' : ""}</label>${inner}${hint ? `<span class="hint">${hint}</span>` : ""}<span class="err">${err || "This field is required"}</span></div>`;
}
const input = (key, val, attrs = "") => `<input class="input" id="f-${key}" data-k="${key}" value="${esc(val)}" ${attrs} />`;
const select = (key, val, list, ph) => `<select class="input" id="f-${key}" data-k="${key}">${options(list, val, ph)}</select>`;
function choices(key, list, cur, { cls = "", name = key, type = "radio" } = {}) {
  return `<div class="choice-grid">${list.map(([v, t, sub], i) => `<div class="choice ${typeof cls === "function" ? cls(v) : cls}"><input type="${type}" name="${name}" id="${name}-${i}" data-k="${key}" value="${esc(v)}" ${cur === v ? "checked" : ""}/><label for="${name}-${i}"><b>${esc(t)}</b>${sub ? `<span>${esc(sub)}</span>` : ""}</label></div>`).join("")}</div>`;
}

function stepAbout() {
  const f = form;
  return `<h2 class="step-title">Let's start with you</h2><p class="step-desc">How should the foundation know and reach you?</p>
  <div class="fields">
    ${field("full_name", "Full name", input("full_name", f.full_name, 'autocomplete="name" placeholder="e.g. Aminata Kamara"'), { req: true, full: true, err: "Please enter your full name" })}
    ${editing
      ? field("email", "Email address", input("email", f.email, 'type="email" readonly'), { req: true, hint: "Your email cannot be changed here. To change it, please contact FTG-SL." })
      : field("email", "Email address", input("email", f.email, 'type="email" autocomplete="email" placeholder="you@example.com"'), { req: true, err: "Please enter a valid email address" })}
    ${field("phone", "Phone / WhatsApp", input("phone", f.phone, 'type="tel" autocomplete="tel" placeholder="+232 76 000 000"'), { hint: "Include the country code" })}
    <div class="field full" data-f="gender"><span class="label">Gender <span class="req">*</span></span>${choices("gender", [["Female", "Female"], ["Male", "Male"], ["Prefer not to say", "Prefer not to say"]], f.gender)}<span class="err">Please choose one</span></div>
    ${field("birth_year", "Year of birth", select("birth_year", f.birth_year, range(THIS_YEAR - 16, 1945)))}
    ${field("home_district", "Home district in Sierra Leone", select("home_district", f.home_district, [...SL_DISTRICTS, "Not from Sierra Leone"]))}
    <div class="hp" aria-hidden="true"><label>Website<input tabindex="-1" autocomplete="off" data-k="website" value="${esc(f.website)}"/></label></div>
  </div>`;
}

function studyCard(s, i) {
  const k = (x) => `s${i}.${x}`;
  const statusCls = (v) => ({ graduated: "green", discontinued: "red" }[v] || "");
  let cond = "";
  if (s.status === "graduated") cond = `<div class="cond graduated">
      ${field(k("end_year"), "Year of graduation", select(k("end_year"), s.end_year, range(THIS_YEAR, 1975)), { req: true, err: "Choose a year on or after the start year" })}
      <div class="field"><span class="label">&nbsp;</span><span class="hint" style="padding-top:12px">🎓 Congratulations, graduate!</span></div></div>`;
  else if (s.status === "discontinued") cond = `<div class="cond discontinued">
      ${field(k("end_year"), "Year you stopped", select(k("end_year"), s.end_year, range(THIS_YEAR, 1975)), { req: true, err: "Choose a year on or after the start year" })}
      ${field(k("stop_reason"), "Main reason", select(k("stop_reason"), s.stop_reason, STOP_REASONS), { req: true })}</div>`;
  else if (s.status === "studying") cond = `<div class="cond studying">
      ${field(k("end_year"), "Expected graduation year", select(k("end_year"), s.end_year, range(THIS_YEAR, THIS_YEAR + 8)))}</div>`;
  else if (s.status === "transferred") cond = `<div class="cond transferred">
      ${field(k("end_year"), "Year you transferred", select(k("end_year"), s.end_year, range(THIS_YEAR, 1975)))}
      <div class="field"><span class="label">&nbsp;</span><span class="hint" style="padding-top:12px">Tip: add your new programme below as another entry.</span></div></div>`;
  const hs = isHighSchool(s);
  return `<div class="study-card" data-i="${i}">
    <div class="head"><h4><span class="tag">#${i + 1}</span>${i === 0 ? "Your programme in Türkiye" : "Another programme"}</h4>
      ${form.studies.length > 1 ? `<button type="button" class="icon-btn" data-remove="${i}" aria-label="Remove programme">${I.trash}</button>` : ""}</div>
    <div class="fields">
      ${field(k("level"), "Level of study", select(k("level"), s.level, LEVELS), { req: true, full: true })}
      ${hs
        ? field(k("university"), "School name", input(k("university"), s.university, 'autocomplete="off" placeholder="e.g. Kayseri Anadolu İmam Hatip Lisesi"'), { req: true, full: true, err: "Please enter the name of your school" })
        : field(k("university"), "University", `<div class="combo">${input(k("university"), s.university, 'autocomplete="off" placeholder="Start typing, e.g. Ankara, Marmara, METU…" role="combobox" aria-autocomplete="list"')}<div class="combo-list" role="listbox"></div></div>`, { req: true, full: true })}
      ${field(k("city"), "City", select(k("city"), s.city, TURKISH_CITIES), { req: true })}
      ${hs
        ? field(k("field"), "Type of high school", select(k("field"), s.field, HIGH_SCHOOL_TYPES), { hint: "Optional" })
        : field(k("field"), "Field / Department", input(k("field"), s.field, 'placeholder="e.g. Civil Engineering"'), { req: true })}
      ${field(k("start_year"), "Year you started", select(k("start_year"), s.start_year, range(THIS_YEAR, 1975)), { req: true })}
      ${field(k("scholarship"), "Funding", select(k("scholarship"), s.scholarship, FUNDING))}
      ${field(k("language"), "Language of instruction", select(k("language"), s.language, ["Turkish", "English", "Arabic", "Mixed", "Other"]))}
      <div class="field full" data-f="${k("status")}"><span class="label">Status of this programme <span class="req">*</span></span>
        ${choices(k("status"), STUDY_STATUS, s.status, { cls: statusCls, name: `st${i}` })}<span class="err">Please choose a status</span></div>
      ${cond}
    </div></div>`;
}
function stepStudies() {
  return `<h2 class="step-title">Your studies in Türkiye</h2><p class="step-desc">Add each school or programme separately, for example your high school (lise), then your Bachelor's and your Master's.</p>
    <div id="studies">${form.studies.map(studyCard).join("")}</div>
    ${form.studies.length < 6 ? `<button type="button" class="add-study" id="add-study">${I.plus} Add another school or programme</button>` : ""}
    <div class="fields" style="margin-top:24px">${field("turkish_level", "Your Turkish language level", select("turkish_level", form.turkish_level, TURKISH_LEVELS))}</div>`;
}

function stepNow() {
  const f = form, working = ["employed", "self", "public"].includes(f.current_status);
  return `<h2 class="step-title">Where are you now?</h2><p class="step-desc">Tell us where life has taken you since Türkiye.</p>
  <div class="fields">
    ${field("current_country", "Country of residence", `${input("current_country", f.current_country, 'list="countries" placeholder="e.g. Sierra Leone" autocomplete="country-name"')}<datalist id="countries">${COUNTRIES.map((c) => `<option value="${esc(c)}">`).join("")}</datalist>`, { req: true })}
    ${field("current_city", "City", input("current_city", f.current_city, 'placeholder="e.g. Freetown"'))}
    <div class="field full" data-f="current_status"><span class="label">What are you doing now? <span class="req">*</span></span>${choices("current_status", CURRENT_STATUS, f.current_status)}<span class="err">Please choose one</span></div>
    ${working ? `
      ${field("organization", f.current_status === "self" ? "Business name" : "Organisation / Employer", input("organization", f.organization, 'placeholder="e.g. Ministry of Health"'))}
      ${field("job_title", "Job title / Role", input("job_title", f.job_title, 'placeholder="e.g. Civil Engineer"'))}
      ${field("sector", "Sector", select("sector", f.sector, SECTORS), { req: true })}` : ""}
    ${f.current_status === "studying" ? field("organization", "Where are you studying?", input("organization", f.organization, 'placeholder="Institution name"')) : ""}
    ${field("linkedin", "LinkedIn profile", input("linkedin", f.linkedin, 'type="url" placeholder="https://linkedin.com/in/…"'), { full: !working, err: "Please enter a full link starting with https://" })}
  </div>`;
}

function stepCommunity() {
  const f = form;
  return `<h2 class="step-title">Join the community</h2><p class="step-desc">How would you like to get involved with FTG-SL? (optional)</p>
  <div class="fields">
    <div class="field full"><span class="label">I'm interested in</span>
      <div class="pills">${SUPPORT_AREAS.map((a, i) => `<div class="choice green"><input type="checkbox" id="sa-${i}" data-arr="support_areas" value="${esc(a)}" ${f.support_areas.includes(a) ? "checked" : ""}/><label for="sa-${i}">${esc(a)}</label></div>`).join("")}</div></div>
    ${field("story", "Share a short story or message", `<textarea class="input" id="f-story" data-k="story" maxlength="2000" placeholder="What did studying in Türkiye mean for you? Any advice for future students?">${esc(f.story)}</textarea>`, { full: true, hint: "Optional · up to 2000 characters" })}
    <div class="field full" data-f="consent">
      <label class="consent"><input type="checkbox" data-k="consent" ${f.consent ? "checked" : ""}/>
        <span>I confirm the information is accurate. I agree that the Foundation of Türkiye Graduates in Sierra Leone may store it and contact me, as described in the <a href="#about" target="_blank">privacy notice</a>. Only anonymous totals will ever be made public. <span class="req" style="color:var(--red)">*</span></span></label>
      <span class="err">Please give your consent to continue</span></div>
  </div>`;
}

function stepReview() {
  const f = form;
  const kv = (pairs) => `<div class="kv">${pairs.filter(([, v]) => v).map(([k, v]) => `<div><small>${k}</small><span>${esc(v)}</span></div>`).join("")}</div>`;
  const sec = (title, i, body) => `<div class="review-sec"><h4>${title}<button type="button" data-goto="${i}">Edit</button></h4>${body}</div>`;
  return `<h2 class="step-title">Review & submit</h2><p class="step-desc">Please check everything looks right.</p>
  ${sec("About you", 0, kv([["Name", f.full_name], ["Email", f.email], ["Phone", f.phone], ["Gender", f.gender], ["Born", f.birth_year], ["Home district", f.home_district]]))}
  ${sec("Studies in Türkiye", 1, `<div class="timeline">${f.studies.map((s) => `<div class="tl-item ${s.status}"><b>${esc(progTitle(s))}</b>
      <span>${esc(s.university)}, ${esc(s.city)} · ${esc(s.start_year)}–${esc(s.end_year || "…")}</span> <span class="badge ${s.status}">${esc(labelOf(STUDY_STATUS, s.status))}</span>
      ${s.stop_reason ? `<span> · ${esc(s.stop_reason)}</span>` : ""}</div>`).join("")}</div>
      ${f.turkish_level ? `<p class="muted" style="margin:14px 0 0;font-size:.9rem">Turkish level: ${esc(f.turkish_level)}</p>` : ""}`)}
  ${sec("Where you are now", 2, kv([["Location", [f.current_city, f.current_country].filter(Boolean).join(", ")], ["Doing", labelOf(CURRENT_STATUS, f.current_status)], ["Organisation", f.organization], ["Role", f.job_title], ["Sector", f.sector], ["LinkedIn", f.linkedin]]))}
  ${sec("Community", 3, kv([["Interests", f.support_areas.join(", ") || "None selected"], ["Message", f.story]]))}`;
}

/* ---------- binding ---------- */
function setPath(path, value) {
  const m = path.match(/^s(\d+)\.(\w+)$/);
  if (m) form.studies[Number(m[1])][m[2]] = value; else form[path] = value;
}
function bindPane(pane) {
  const onChange = (e) => {
    const t = e.target;
    if (t.dataset.arr) {
      const arr = form[t.dataset.arr];
      form[t.dataset.arr] = t.checked ? [...new Set([...arr, t.value])] : arr.filter((x) => x !== t.value);
    } else if (t.dataset.k) {
      setPath(t.dataset.k, t.type === "checkbox" ? t.checked : t.value);
      t.closest(".field")?.classList.remove("invalid");
      // structural changes → re-render this step
      if (e.type === "change" && (/\.(status|level)$/.test(t.dataset.k) || t.dataset.k === "current_status")) {
        if (/\.status$/.test(t.dataset.k)) { const s = form.studies[parseInt(t.dataset.k.slice(1), 10)]; s.end_year = ""; s.stop_reason = ""; }
        if (/\.level$/.test(t.dataset.k)) {
          // "field" means a department for universities but a school type for high schools
          const s = form.studies[parseInt(t.dataset.k.slice(1), 10)];
          if ((t.value === "highschool") !== HIGH_SCHOOL_TYPES.includes(s.field)) s.field = "";
        }
        const y = scrollY; renderStep(); scrollTo({ top: y });
      }
    }
    saveDraft();
  };
  pane.addEventListener("input", onChange);
  pane.addEventListener("change", onChange);
  pane.addEventListener("click", (e) => {
    const rm = e.target.closest("[data-remove]");
    if (rm) { form.studies.splice(Number(rm.dataset.remove), 1); saveDraft(); renderStep(); }
    if (e.target.closest("#add-study")) {
      form.studies.push(blankStudy()); saveDraft(); renderStep();
      const cards = $$(".study-card"); cards.at(-1).scrollIntoView({ behavior: "smooth", block: "center" });
      setTimeout(() => cards.at(-1).querySelector("input")?.focus({ preventScroll: true }), 400);
    }
    const g = e.target.closest("[data-goto]");
    if (g) go(Number(g.dataset.goto));
  });
}

function setupCombo(box) {
  const inp = box.querySelector("input"), list = box.querySelector(".combo-list");
  const idx = Number(inp.dataset.k.match(/^s(\d+)/)[1]);
  let items = [], hl = -1;
  const hiText = (name, q) => {
    if (!q) return esc(name);
    const n = fold(name), i = n.indexOf(q);
    return i < 0 || n.length !== name.length ? esc(name) : esc(name.slice(0, i)) + "<mark>" + esc(name.slice(i, i + q.length)) + "</mark>" + esc(name.slice(i + q.length));
  };
  const render = () => {
    const q = norm(inp.value.trim());
    const toks = q.split(/\s+/).filter(Boolean);
    items = UNIVERSITIES.filter(([n, c, a]) => { const hay = norm(`${n} ${c} ${a || ""}`); return toks.every((t) => hay.includes(t)); }).slice(0, 8);
    hl = items.length ? 0 : -1;
    list.innerHTML = items.map(([n, c], i) => `<div class="combo-opt ${i === hl ? "hl" : ""}" role="option" data-i="${i}"><span>${hiText(n, toks[0] || "")}</span><small>${esc(c)}</small></div>`).join("")
      + (inp.value.trim() && !items.some(([n]) => n === inp.value.trim()) ? `<div class="combo-opt other" data-i="-1">Use “${esc(inp.value.trim())}” (not listed)</div>` : "");
    box.classList.toggle("open", !!list.innerHTML);
  };
  const choose = (i) => {
    if (i >= 0 && items[i]) {
      const [n, c] = items[i];
      inp.value = n; form.studies[idx].university = n; form.studies[idx].city = c;
      const citySel = $(`[data-k="s${idx}.city"]`); if (citySel) { citySel.value = c; citySel.closest(".field").classList.remove("invalid"); }
    }
    box.classList.remove("open"); inp.closest(".field").classList.remove("invalid"); saveDraft();
  };
  inp.addEventListener("input", render);
  inp.addEventListener("focus", render);
  inp.addEventListener("blur", () => setTimeout(() => box.classList.remove("open"), 150));
  inp.addEventListener("keydown", (e) => {
    if (!box.classList.contains("open")) return;
    const opts = $$(".combo-opt", list);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault(); hl = (hl + (e.key === "ArrowDown" ? 1 : -1) + opts.length) % opts.length;
      opts.forEach((o, i) => o.classList.toggle("hl", i === hl)); opts[hl]?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter") { e.preventDefault(); choose(Number(opts[hl]?.dataset.i ?? -1)); }
    else if (e.key === "Escape") box.classList.remove("open");
  });
  list.addEventListener("mousedown", (e) => { const o = e.target.closest(".combo-opt"); if (o) { e.preventDefault(); choose(Number(o.dataset.i)); } });
}

/* ---------- validation ---------- */
function validate(i) {
  const f = form, errs = [];
  const req = (k, v) => { if (v === undefined || v === null || String(v).trim() === "") errs.push(k); };
  if (i === 0) {
    if (f.full_name.trim().length < 2) errs.push("full_name");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email.trim())) errs.push("email");
    req("gender", f.gender);
  }
  if (i === 1) f.studies.forEach((s, n) => {
    const k = (x) => `s${n}.${x}`;
    ["university", "city", "level", "start_year", "status"].forEach((x) => req(k(x), s[x]));
    if (!isHighSchool(s)) req(k("field"), s.field);
    if (s.status === "graduated" || s.status === "discontinued") {
      if (!s.end_year || (s.start_year && Number(s.end_year) < Number(s.start_year))) errs.push(k("end_year"));
    }
    if (s.status === "discontinued") req(k("stop_reason"), s.stop_reason);
  });
  if (i === 2) {
    req("current_country", f.current_country); req("current_status", f.current_status);
    if (["employed", "self", "public"].includes(f.current_status)) req("sector", f.sector);
    if (f.linkedin && !/^https?:\/\/\S+\.\S+/.test(f.linkedin.trim())) errs.push("linkedin");
  }
  if (i === 3 && !f.consent) errs.push("consent");

  if (i === step) {
    $$(".field.invalid").forEach((x) => x.classList.remove("invalid"));
    errs.forEach((k) => $(`.field[data-f="${CSS.escape(k)}"]`)?.classList.add("invalid"));
    if (errs.length) {
      const first = $(`.field[data-f="${CSS.escape(errs[0])}"]`);
      first?.scrollIntoView({ behavior: "smooth", block: "center" });
      first?.querySelector("input,select,textarea")?.focus({ preventScroll: true });
      toast(errs.length === 1 ? "Please complete the highlighted field." : `Please complete the ${errs.length} highlighted fields.`, "error");
    }
  }
  return errs.length === 0;
}

/* ---------- submit ---------- */
async function submit() {
  for (let i = 0; i < 4; i++) if (!validate(i)) { step = i; renderStep(); validate(i); return; }
  const btn = $("#next");
  btn.disabled = true; btn.innerHTML = "Submitting…";
  const ref = "FTG-" + Math.random().toString(36).slice(2, 8).toUpperCase();
  const t = (v) => (typeof v === "string" ? v.trim() : v);
  const num = (v) => (v === "" || v == null ? null : Number(v));
  const f = form;
  const working = ["employed", "self", "public"].includes(f.current_status);
  const record = {
    reference_code: ref, full_name: t(f.full_name), gender: f.gender, birth_year: num(f.birth_year), email: t(f.email).toLowerCase(),
    phone: t(f.phone), home_district: f.home_district,
    studies: f.studies.map((s) => ({ ...Object.fromEntries(Object.entries(s).map(([k, v]) => [k, t(v)])), start_year: num(s.start_year), end_year: num(s.end_year) })),
    turkish_level: f.turkish_level, current_country: canonCountry(t(f.current_country)), current_city: t(f.current_city), current_status: f.current_status,
    organization: working || f.current_status === "studying" ? t(f.organization) : "", job_title: working ? t(f.job_title) : "", sector: working ? f.sector : "",
    linkedin: t(f.linkedin), support_areas: f.support_areas, story: t(f.story), consent: true,
  };
  if (editing) {
    const { email, code } = editing;
    delete record.reference_code; delete record.email; delete record.consent;
    try {
      if (!(await store.updateMyRegistration(email, code, record))) throw new Error("not found");
      editing = null;
      showUpdated(code, record.full_name);
    } catch (e) {
      console.error(e);
      btn.disabled = false; btn.innerHTML = `Save changes ${I.arrow}`;
      toast(/too_many/.test(e.message) ? "Too many attempts. Please wait an hour and try again." : "Could not save your changes. Please check your connection and try again.", "error");
    }
    return;
  }
  try {
    if (!f.website) await store.submitGraduate(record); // honeypot: bots fill the hidden field
    localStorage.removeItem(DRAFT_KEY);
    showSuccess(ref, record.full_name);
  } catch (e) {
    console.error(e);
    btn.disabled = false; btn.innerHTML = `Submit registration ${I.arrow}`;
    if (e.code === "duplicate") { showAlreadyRegistered(record.email); return; }
    toast("Something went wrong. Please check your connection and try again.", "error");
  }
}

function showSuccess(ref, name) {
  view.innerHTML = demoBanner() + `<div class="wrap"><div class="success">
    <div class="check">${I.check}</div>
    <h1>Thank you, ${esc(name.split(" ")[0])}!</h1>
    <p class="muted">Your journey has been added to the FTG-SL registry. <b>Save this reference code</b> (take a screenshot). With it and your email you can update your details at any time under <a href="#update">Update my details</a>:</p>
    <div class="refcode">${esc(ref)}</div>
    <div class="hero-cta" style="justify-content:center">
      <a href="#community" class="btn btn-primary">See the community ${I.arrow}</a>
      <a href="#home" class="btn btn-ghost">Back to home</a>
    </div>
    <p class="muted" style="margin-top:26px;font-size:.9rem">Know other Türkiye graduates? Share this page with them 💙</p>
  </div></div>`;
  window.scrollTo({ top: 0 });
  confetti();
}

function showUpdated(code, name) {
  view.innerHTML = demoBanner() + `<div class="wrap"><div class="success">
    <div class="check">${I.check}</div>
    <h1>Saved, ${esc(name.split(" ")[0])}!</h1>
    <p class="muted">Your details have been updated. Your reference code stays the same:</p>
    <div class="refcode">${esc(code.trim().toUpperCase())}</div>
    <div class="hero-cta" style="justify-content:center">
      <a href="#community" class="btn btn-primary">See the community ${I.arrow}</a>
      <a href="#home" class="btn btn-ghost">Back to home</a>
    </div>
  </div></div>`;
  window.scrollTo({ top: 0 });
  confetti();
}

function showAlreadyRegistered(email) {
  view.innerHTML = demoBanner() + `<div class="wrap"><div class="success">
    <h1>You are already registered</h1>
    <p class="muted">The email <b>${esc(email)}</b> is already in the FTG-SL registry, so you don't need to register again. To change your details, use your email and the reference code you received when you registered.</p>
    <div class="hero-cta" style="justify-content:center">
      <a href="#update" class="btn btn-primary">Update my details ${I.arrow}</a>
      <a href="#home" class="btn btn-ghost">Back to home</a>
    </div>
  </div></div>`;
  window.scrollTo({ top: 0 });
}

/* ═══════════════════════ Update my details ═══════════════════════ */
function viewUpdate(el) {
  el.innerHTML = `<div class="wrap"><div class="login-card">
    <img src="assets/emblem.png" alt="" />
    <h1>Update my details</h1>
    <p class="muted">Already registered? Enter the email you registered with and your reference code (it looks like <b>FTG-AB12CD</b>).</p>
    <form id="lookup" novalidate>
      <div class="field"><label for="u-email">Email address</label><input class="input" id="u-email" type="email" required autocomplete="email" placeholder="you@example.com"/></div>
      <div class="field"><label for="u-code">Reference code</label><input class="input" id="u-code" required autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="FTG-XXXXXX" style="text-transform:uppercase;letter-spacing:.08em"/></div>
      <button class="btn btn-primary" type="submit">Open my registration ${I.arrow}</button>
    </form>
    <p class="muted" style="font-size:.88rem;margin-top:22px">Lost your reference code? Contact the FTG-SL team and give your full name and email. An administrator can look it up for you.</p>
    <p class="muted" style="font-size:.88rem">Not registered yet? <a href="#register">Register here</a></p>
  </div></div>`;
  $("#lookup").onsubmit = async (e) => {
    e.preventDefault();
    const email = $("#u-email").value.trim(), code = $("#u-code").value.trim().toUpperCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return toast("Please enter a valid email address.", "error");
    if (code.length < 6) return toast("Please enter your reference code, e.g. FTG-AB12CD.", "error");
    const b = e.target.querySelector("button"); b.disabled = true; b.innerHTML = "Checking…";
    try {
      const rec = await store.getMyRegistration(email, code);
      if (!rec) { toast("We couldn't find a registration with this email and reference code. Please check both.", "error"); b.disabled = false; b.innerHTML = `Open my registration ${I.arrow}`; return; }
      editing = { email, code };
      viewRegister(el, rec);
      reveal(el);
      window.scrollTo({ top: 0 });
    } catch (err) {
      console.error(err);
      toast(/too_many/.test(err.message) ? "Too many attempts. Please wait an hour and try again." : "Something went wrong. Please check your connection and try again.", "error");
      b.disabled = false; b.innerHTML = `Open my registration ${I.arrow}`;
    }
  };
}

/* ═══════════════════════ Admin ═══════════════════════ */
const adminState = { rows: [], q: "", status: "", country: "", sort: "created_at", dir: -1, page: 0 };
const PAGE = 25;
const latest = (r) => (r.studies || []).at(-1) || {};

async function viewAdmin(el) {
  el.innerHTML = `<div class="wrap"><div class="login-card"><div class="skel" style="height:240px"></div></div></div>`;
  let ok = false;
  try { ok = await store.isAdmin(); } catch (e) { console.error(e); }
  ok ? renderDashboard(el) : renderLogin(el);
}

function renderLogin(el) {
  el.innerHTML = `<div class="wrap"><div class="login-card">
    <img src="assets/emblem.png" alt="" />
    <h1>Admin sign in</h1><p class="muted">For authorised FTG-SL administrators only.</p>
    <form id="login">
      ${store.IS_DEMO ? "" : `<div class="field"><label for="a-email">Email</label><input class="input" id="a-email" type="email" required autocomplete="username"/></div>`}
      <div class="field"><label for="a-pw">${store.IS_DEMO ? "Passcode" : "Password"}</label><div class="pw-wrap"><input class="input" id="a-pw" type="password" required autocomplete="current-password"/><button type="button" class="pw-toggle" id="pw-toggle" aria-label="Show password" aria-pressed="false" title="Show password"><svg class="eye-show" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg><svg class="eye-hide" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 5.1A10.7 10.7 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.1M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7c1.9 0 3.6-.6 5-1.5M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg></button></div></div>
      <button class="btn btn-primary" type="submit">Sign in ${I.arrow}</button>
    </form>
    ${store.IS_DEMO ? `<div class="demo-note"><b>Demo mode:</b> the passcode is <code>${esc(CONFIG.DEMO_ADMIN_PASSCODE)}</code>. Change it in <code>js/config.js</code>. Once Supabase is connected, admins sign in with email and password.</div>` : ""}
  </div></div>`;
  // Eye button: show or hide the password while typing.
  $("#pw-toggle").onclick = () => {
    const pw = $("#a-pw"), t = $("#pw-toggle"), show = pw.type === "password";
    pw.type = show ? "text" : "password";
    const label = show ? "Hide password" : "Show password";
    t.setAttribute("aria-pressed", String(show)); t.setAttribute("aria-label", label); t.title = label;
    pw.focus({ preventScroll: true });
    try { pw.setSelectionRange(pw.value.length, pw.value.length); } catch (_) {}
  };
  $("#login").onsubmit = async (e) => {
    e.preventDefault();
    const b = e.target.querySelector('button[type="submit"]'); b.disabled = true;
    const pw = $("#a-pw"); if (pw.type !== "password") $("#pw-toggle").click(); // hide it again when signing in
    try { await store.adminSignIn($("#a-email")?.value, $("#a-pw").value); renderDashboard(el); }
    catch (err) { toast(err.message || "Sign in failed", "error"); b.disabled = false; }
  };
}

async function renderDashboard(el) {
  el.innerHTML = `<div class="wrap admin"><div class="skel" style="height:400px;border-radius:20px"></div></div>`;
  try { adminState.rows = await store.listGraduates(); }
  catch (e) { console.error(e); el.innerHTML = `<div class="wrap"><div class="card empty" style="margin:60px 0">Could not load records: ${esc(e.message)}</div></div>`; return; }
  const rows = adminState.rows, s = store.computeStats(rows);
  const countries = [...new Set(rows.map((r) => canonCountry(r.current_country)).filter(Boolean))].sort();
  el.innerHTML = `<div class="wrap admin">
    <div class="admin-tabs" role="tablist">
      <button class="admin-tab on" data-tab="g" role="tab" aria-selected="true">Graduates</button>
      <button class="admin-tab" data-tab="m" role="tab" aria-selected="false">Masterclass</button>
    </div>
    <div class="admin-top">
      <div><span class="section-head" style="margin:0"><span class="kicker">Administration</span></span><h1>Graduate registry</h1></div>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        ${store.IS_DEMO ? `<button class="btn btn-ghost btn-sm" id="reset-demo">Reset demo data</button><button class="btn btn-ghost btn-sm" id="clear-demo">Clear all</button>` : ""}
        <button class="btn btn-ghost btn-sm" id="export">${I.download} Export CSV</button>
        <button class="btn btn-danger btn-sm" id="logout">Sign out</button>
      </div>
    </div>
    <div class="admin-kpis">
      ${[[s.total, "Total registered"], [s.graduated, "Graduated"], [s.studying, "Still studying"], [s.discontinued, "Discontinued"], [s.countries, "Countries"]].map(([n, l]) => `<div class="kpi"><b data-count="${n}">0</b><span>${l}</span></div>`).join("")}
    </div>
    <div class="toolbar">
      <div class="search">${I.search}<input class="input" id="q" placeholder="Search name, email, university, field, city…" value="${esc(adminState.q)}"/></div>
      <select class="input" id="fs">${options(STUDY_STATUS, adminState.status, "All statuses")}</select>
      <select class="input" id="fc">${options(countries, adminState.country, "All countries")}</select>
    </div>
    <div class="table-wrap"><table>
      <thead><tr>
        <th data-sort="full_name">Graduate</th><th data-sort="uni">School / University (latest)</th><th data-sort="status">Status</th>
        <th data-sort="year" class="hide-sm">Year</th><th data-sort="country" class="hide-sm">Now</th><th data-sort="created_at" class="hide-sm">Registered</th>
      </tr></thead><tbody id="tbody"></tbody></table></div>
    <div class="pager" id="pager"></div>
  </div>`;
  countUp(el);
  $("#q").oninput = (e) => { adminState.q = e.target.value; adminState.page = 0; renderTable(); };
  $("#fs").onchange = (e) => { adminState.status = e.target.value; adminState.page = 0; renderTable(); };
  $("#fc").onchange = (e) => { adminState.country = e.target.value; adminState.page = 0; renderTable(); };
  $$("th[data-sort]").forEach((th) => (th.onclick = () => {
    const k = th.dataset.sort; adminState.dir = adminState.sort === k ? -adminState.dir : 1; adminState.sort = k; renderTable();
  }));
  $("#export").onclick = () => exportCSV(filtered());
  $("#logout").onclick = async () => { await store.adminSignOut(); toast("Signed out"); renderLogin(el); };
  $("#reset-demo")?.addEventListener("click", () => { store.resetDemo(); toast("Demo data restored"); renderDashboard(el); });
  $("#clear-demo")?.addEventListener("click", async () => { if (await askConfirm("Remove all demo records from this browser?", "Remove all")) { store.resetDemo(true); renderDashboard(el); } });
  $("#tbody").onclick = (e) => { const tr = e.target.closest("tr[data-id]"); if (tr) openDrawer(adminState.rows.find((r) => String(r.id) === tr.dataset.id), el); };
  bindTabs(el);
  renderTable();
}

/* ── Masterclass applications (SL-MOIC Public Speaking Masterclass) ── */
const MC_COLS = [["Submitted", "created_at"], ["Full name", "full_name"], ["Phone", "phone"], ["Email", "email"], ["SL-MOIC editions", "editions"], ["Roles", "roles"],
  ["Speaking experience", "experience_level"], ["Feeling when speaking", "speaking_feeling"], ["Biggest challenge", "biggest_challenge"], ["Top 3 skills", "top_skills"],
  ["Development goal", "development_goal"], ["Commitment", "commitment"]];
const mcState = { rows: [], q: "" };
const fmtDT = (d) => new Date(d).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });

function bindTabs(el) {
  $$(".admin-tab").forEach((b) => (b.onclick = () => (b.dataset.tab === "m" ? renderMasterclass(el) : renderDashboard(el))));
}

async function renderMasterclass(el) {
  el.innerHTML = `<div class="wrap admin"><div class="skel" style="height:400px;border-radius:20px"></div></div>`;
  try { mcState.rows = await store.listMasterclass(); }
  catch (e) { console.error(e); el.innerHTML = `<div class="wrap"><div class="card empty" style="margin:60px 0">Could not load applications: ${esc(e.message)}</div></div>`; return; }
  const rows = mcState.rows;
  const committed = rows.filter((r) => (r.commitment || "").startsWith("Yes")).length;
  const discuss = rows.filter((r) => (r.commitment || "").startsWith("I may")).length;
  el.innerHTML = `<div class="wrap admin">
    <div class="admin-tabs" role="tablist">
      <button class="admin-tab" data-tab="g" role="tab" aria-selected="false">Graduates</button>
      <button class="admin-tab on" data-tab="m" role="tab" aria-selected="true">Masterclass</button>
    </div>
    <div class="admin-top">
      <div><span class="section-head" style="margin:0"><span class="kicker">SL-MOIC Public Speaking Masterclass</span></span><h1>Masterclass applications</h1></div>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <button class="btn btn-ghost btn-sm" id="mc-export">${I.download} Export CSV (Excel)</button>
        <button class="btn btn-danger btn-sm" id="logout">Sign out</button>
      </div>
    </div>
    <div class="admin-kpis">
      ${[[rows.length, "Applications"], [committed, "Fully committed"], [discuss, "Need to discuss schedule"]].map(([n, l]) => `<div class="kpi"><b data-count="${n}">0</b><span>${l}</span></div>`).join("")}
    </div>
    <div class="toolbar"><div class="search">${I.search}<input class="input" id="mc-q" placeholder="Search name, email, phone…" value="${esc(mcState.q)}"/></div></div>
    <div class="table-wrap mc-table"><table>
      <thead><tr>${MC_COLS.map(([l]) => `<th>${l}</th>`).join("")}</tr></thead><tbody id="mc-body"></tbody></table></div>
  </div>`;
  countUp(el);
  const draw = () => {
    const q = mcState.q.trim().toLowerCase();
    const list = q ? rows.filter((r) => [r.full_name, r.email, r.phone].join(" ").toLowerCase().includes(q)) : rows;
    $("#mc-body").innerHTML = list.length
      ? list.map((r) => `<tr>${MC_COLS.map(([, k]) => `<td>${esc(k === "created_at" ? fmtDT(r[k]) : r[k])}</td>`).join("")}</tr>`).join("")
      : `<tr><td colspan="${MC_COLS.length}" class="empty">${rows.length ? "No matches." : "No applications yet."}</td></tr>`;
    return list;
  };
  let shown = draw();
  $("#mc-q").oninput = (e) => { mcState.q = e.target.value; shown = draw(); };
  $("#mc-export").onclick = () => exportMasterclass(shown);
  $("#logout").onclick = async () => { await store.adminSignOut(); toast("Signed out"); renderLogin(el); };
  bindTabs(el);
}

function exportMasterclass(rows) {
  const cell = (v) => { let s = String(v ?? ""); if (/^[=+\-@]/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const lines = rows.map((r) => MC_COLS.map(([, k]) => cell(k === "created_at" ? fmtDT(r[k]) : r[k])).join(","));
  const blob = new Blob(["﻿" + [MC_COLS.map(([l]) => l).join(","), ...lines].join("\r\n")], { type: "text/csv;charset=utf-8" });
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: `sl-moic-masterclass-applications-${new Date().toISOString().slice(0, 10)}.csv` });
  a.click(); URL.revokeObjectURL(a.href);
  toast(`Exported ${rows.length} applications`);
}

function filtered() {
  const { rows, q, status, country, sort, dir } = adminState;
  const nq = norm(q.trim());
  const key = {
    full_name: (r) => r.full_name.toLowerCase(), uni: (r) => latest(r).university || "", status: (r) => latest(r).status || "",
    year: (r) => Number(latest(r).end_year) || 0, country: (r) => r.current_country || "", created_at: (r) => r.created_at,
  }[sort];
  return rows.filter((r) => {
    if (status && !(r.studies || []).some((s) => s.status === status)) return false;
    if (country && canonCountry(r.current_country) !== country) return false;
    if (!nq) return true;
    const hay = norm([r.full_name, r.email, r.phone, r.reference_code, r.current_country, r.current_city, r.organization, r.job_title,
      ...(r.studies || []).flatMap((s) => [s.university, s.city, s.field])].join(" "));
    return nq.split(/\s+/).every((t) => hay.includes(t));
  }).sort((a, b) => { const x = key(a), y = key(b); return (x > y ? 1 : x < y ? -1 : 0) * dir; });
}

function renderTable() {
  const list = filtered(), pages = Math.max(1, Math.ceil(list.length / PAGE));
  adminState.page = Math.min(adminState.page, pages - 1);
  const slice = list.slice(adminState.page * PAGE, (adminState.page + 1) * PAGE);
  $("#tbody").innerHTML = slice.length ? slice.map((r) => {
    const l = latest(r);
    return `<tr data-id="${esc(r.id)}">
      <td><div class="person"><span class="av" style="background:${colorFor(r.full_name)}">${esc(initials(r.full_name))}</span><div><b>${esc(r.full_name)}</b><small>${esc(r.email)}</small></div></div></td>
      <td><div>${esc(l.university)}</div><small class="muted">${esc(labelOf(LEVELS, l.level))} · ${esc(l.city)}</small></td>
      <td><span class="badge ${esc(l.status)}">${esc(labelOf(STUDY_STATUS, l.status))}</span>${r.demo ? ' <span class="badge demo">demo</span>' : ""}</td>
      <td class="hide-sm">${esc(l.end_year || "—")}</td>
      <td class="hide-sm"><div>${esc(r.current_country || "—")}</div><small class="muted">${esc(labelOf(CURRENT_STATUS, r.current_status))}</small></td>
      <td class="hide-sm">${fmtDate(r.created_at)}</td></tr>`;
  }).join("") : `<tr><td colspan="6" class="empty">No graduates match your filters.</td></tr>`;
  $$("th[data-sort]").forEach((th) => (th.textContent = th.textContent.replace(/ [↑↓]$/, "") + (th.dataset.sort === adminState.sort ? (adminState.dir > 0 ? " ↑" : " ↓") : "")));
  $("#pager").innerHTML = `<span>Showing ${list.length ? adminState.page * PAGE + 1 : 0}–${Math.min(list.length, (adminState.page + 1) * PAGE)} of ${list.length}</span>
    <span class="btns"><button class="btn btn-ghost btn-sm" id="pp" ${adminState.page === 0 ? "disabled" : ""}>${I.back}</button><button class="btn btn-ghost btn-sm" id="pn" ${adminState.page >= pages - 1 ? "disabled" : ""}>${I.arrow}</button></span>`;
  $("#pp").onclick = () => { adminState.page--; renderTable(); };
  $("#pn").onclick = () => { adminState.page++; renderTable(); };
}

function openDrawer(r, el) {
  if (!r) return;
  const root = $("#modal-root");
  const kv = (pairs) => `<div class="kv">${pairs.filter(([, v]) => v).map(([k, v]) => `<div><small>${k}</small><span>${v}</span></div>`).join("")}</div>`;
  root.innerHTML = `<div class="overlay" id="ov"></div><aside class="drawer" role="dialog" aria-modal="true" aria-label="Graduate details">
    <button class="icon-btn close" id="dc" aria-label="Close">${I.x}</button>
    <span class="av" style="background:${colorFor(r.full_name)};width:64px;height:64px;font-size:1.2rem">${esc(initials(r.full_name))}</span>
    <h2>${esc(r.full_name)}</h2>
    <div class="muted" style="font-size:.9rem">Ref <b>${esc(r.reference_code)}</b> · registered ${fmtDate(r.created_at)}${r.updated_at ? ` · updated by the graduate ${fmtDate(r.updated_at)}` : ""}</div>
    <section><h4>Contact</h4>${kv([
      ["Email", `<a href="mailto:${esc(r.email)}">${esc(r.email)}</a>`], ["Phone", r.phone ? `<a href="https://wa.me/${esc(String(r.phone).replace(/\D/g, ""))}" target="_blank" rel="noopener">${esc(r.phone)}</a>` : ""],
      ["Gender", esc(r.gender)], ["Born", esc(r.birth_year)], ["Home district", esc(r.home_district)], ["Turkish level", esc(r.turkish_level)]])}</section>
    <section><h4>Studies in Türkiye</h4><div class="timeline">${(r.studies || []).map((s) => `<div class="tl-item ${esc(s.status)}">
      <b>${esc(progTitle(s))}</b><span>${esc(s.university)}, ${esc(s.city)}</span><br/>
      <span>${esc(s.start_year)} – ${esc(s.end_year || "…")} · ${esc(s.scholarship || "")} ${s.language ? "· " + esc(s.language) : ""}</span>
      <div style="margin-top:4px"><span class="badge ${esc(s.status)}">${esc(labelOf(STUDY_STATUS, s.status))}</span> ${s.stop_reason ? `<span class="muted" style="font-size:.85rem">${esc(s.stop_reason)}</span>` : ""}</div></div>`).join("")}</div></section>
    <section><h4>Now</h4>${kv([
      ["Location", esc([r.current_city, r.current_country].filter(Boolean).join(", "))], ["Doing", esc(labelOf(CURRENT_STATUS, r.current_status))],
      ["Organisation", esc(r.organization)], ["Role", esc(r.job_title)], ["Sector", esc(r.sector)],
      ["LinkedIn", /^https?:\/\//.test(r.linkedin || "") ? `<a href="${esc(r.linkedin)}" target="_blank" rel="noopener">Open profile</a>` : esc(r.linkedin)]])}</section>
    ${(r.support_areas || []).length || r.story ? `<section><h4>Community</h4>
      <div class="city-cloud">${(r.support_areas || []).map((a) => `<span>${esc(a)}</span>`).join("")}</div>
      ${r.story ? `<p style="margin-top:14px;white-space:pre-wrap">“${esc(r.story)}”</p>` : ""}</section>` : ""}
    <section style="border-top:1px solid var(--line);padding-top:20px"><button class="btn btn-danger btn-sm" id="del">${I.trash} Delete record</button></section>
  </aside>`;
  const close = () => { root.innerHTML = ""; document.removeEventListener("keydown", onKey); };
  const onKey = (e) => e.key === "Escape" && close();
  document.addEventListener("keydown", onKey);
  $("#ov").onclick = close; $("#dc").onclick = close; $("#dc").focus();
  $("#del").onclick = async () => {
    if (!(await askConfirm(`Permanently delete the record for ${r.full_name}?`, "Delete"))) return;
    try { await store.deleteGraduate(r.id); close(); toast("Record deleted"); renderDashboard(el); }
    catch (e) { toast(e.message || "Delete failed", "error"); }
  };
}

function exportCSV(rows) {
  const maxS = Math.max(1, ...rows.map((r) => (r.studies || []).length));
  const sCols = ["university", "city", "level", "field", "language", "scholarship", "start_year", "status", "end_year", "stop_reason"];
  const head = ["reference_code", "registered_at", "full_name", "gender", "birth_year", "email", "phone", "home_district", "turkish_level",
    ...range(1, maxS).flatMap((n) => sCols.map((c) => `study${n}_${c}`)),
    "current_country", "current_city", "current_status", "organization", "job_title", "sector", "linkedin", "support_areas", "story"];
  const cell = (v) => { let s = String(v ?? ""); if (/^[=+\-@]/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const lines = rows.map((r) => [r.reference_code, r.created_at, r.full_name, r.gender, r.birth_year, r.email, r.phone, r.home_district, r.turkish_level,
    ...range(1, maxS).flatMap((n) => { const s = (r.studies || [])[n - 1] || {}; return sCols.map((c) => (c === "level" ? labelOf(LEVELS, s[c] || "") : c === "status" ? labelOf(STUDY_STATUS, s[c] || "") : s[c])); }),
    r.current_country, r.current_city, labelOf(CURRENT_STATUS, r.current_status || ""), r.organization, r.job_title, r.sector, r.linkedin, (r.support_areas || []).join("; "), r.story].map(cell).join(","));
  const blob = new Blob(["\ufeff" + [head.join(","), ...lines].join("\r\n")], { type: "text/csv;charset=utf-8" });
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: `ftg-sl-graduates-${new Date().toISOString().slice(0, 10)}.csv` });
  a.click(); URL.revokeObjectURL(a.href);
  toast(`Exported ${rows.length} records`);
}

/* ═══════════════════════ Boot ═══════════════════════ */
$("#year").textContent = THIS_YEAR;
$("#contact-email").textContent = CONFIG.CONTACT_EMAIL;
$("#contact-email").href = `mailto:${CONFIG.CONTACT_EMAIL}`;
$("#burger").onclick = (e) => {
  const open = $("#links").classList.toggle("open");
  e.currentTarget.setAttribute("aria-expanded", String(open));
};
addEventListener("scroll", () => $("#nav").classList.toggle("scrolled", scrollY > 8), { passive: true });
addEventListener("hashchange", route);
route();
window.__ftgStarted = true;
