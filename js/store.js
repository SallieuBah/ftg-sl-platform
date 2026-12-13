// Data layer: Supabase when configured, otherwise a local demo store.
import { CONFIG } from "./config.js";
import { UNIVERSITIES, FUNDING, SECTORS, SL_DISTRICTS, STOP_REASONS } from "./data.js";
import { canonCountry, mergeCountries } from "./map.js";

export const IS_DEMO = !CONFIG.SUPABASE_URL || !CONFIG.SUPABASE_ANON_KEY;

let _sb = null;
async function sb() {
  if (!_sb) {
    const { createClient } = await import("@supabase/supabase-js"); // bundled at build time
    _sb = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
  }
  return _sb;
}

/* ───────────────────────── Demo store ───────────────────────── */
const LS_KEY = "ftg.demo.graduates.v1";
const LS_ADMIN = "ftg.demo.admin";

function rng(seed) {
  return () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
}

function seedDemo() {
  const r = rng(20261202);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const first = ["Mohamed","Fatmata","Ibrahim","Aminata","Abdul","Mariama","Alhaji","Isatu","Sorie","Kadiatu","Musa","Hawa","Alusine","Zainab","Foday","Adama","Ishmael","Christiana","Joseph","Fatima","Osman","Haja","Sulaiman","Mabinty"];
  const last = ["Kamara","Sesay","Bangura","Conteh","Koroma","Turay","Jalloh","Kanu","Mansaray","Fofanah","Barrie","Kargbo","Bah","Sankoh","Kallon","Tarawally"];
  const fields = ["Computer Engineering","Medicine","Civil Engineering","International Relations","Business Administration","Economics","Theology","Electrical Engineering","Public Health","Agriculture","Political Science","Pharmacy","Architecture","Nursing","Law","Mechanical Engineering"];
  const popular = UNIVERSITIES.filter((u) => ["İstanbul","Ankara","İzmir","Bursa","Konya","Sakarya","Kayseri","Eskişehir","Samsun","Trabzon","Erzurum","Gaziantep"].includes(u[1]));
  const rows = [];
  for (let i = 0; i < 64; i++) {
    const fn = pick(first), ln = pick(last);
    const u = r() < 0.8 ? pick(popular) : pick(UNIVERSITIES);
    const start = 2006 + Math.floor(r() * 16);
    const roll = r();
    const status = roll < 0.66 ? "graduated" : roll < 0.84 ? "studying" : "discontinued";
    const level = pick(["bachelor","bachelor","bachelor","master","master","phd","medicine","associate"]);
    const dur = level === "master" ? 2 : level === "phd" ? 4 : level === "medicine" ? 6 : level === "associate" ? 2 : 4;
    const studies = [{
      university: u[0], city: u[1], level, field: pick(fields), scholarship: pick(FUNDING.slice(0, 5)),
      language: pick(["Turkish","Turkish","English"]), start_year: start,
      status,
      end_year: status === "graduated" ? Math.min(start + dur + Math.floor(r() * 2), 2026) : status === "studying" ? 2027 + Math.floor(r() * 2) : start + 1 + Math.floor(r() * 2),
      stop_reason: status === "discontinued" ? pick(STOP_REASONS) : "",
    }];
    if (status === "graduated" && level === "bachelor" && r() < 0.3) {
      const u2 = pick(popular);
      const s2 = studies[0].end_year;
      studies.push({ university: u2[0], city: u2[1], level: "master", field: studies[0].field, scholarship: studies[0].scholarship, language: "English", start_year: s2, status: s2 + 2 <= 2026 ? "graduated" : "studying", end_year: s2 + 2, stop_reason: "" });
    }
    const last_ = studies[studies.length - 1];
    const cur = last_.status === "studying" ? "studying" : pick(["employed","employed","employed","public","self","seeking","studying"]);
    const country = last_.status === "studying" ? "Türkiye" : r() < 0.62 ? "Sierra Leone" : pick(["Türkiye","Türkiye","United Kingdom","Germany","Ghana","Qatar","United States","Guinea"]);
    const created = new Date(Date.UTC(2025, 0, 1) + Math.floor(r() * 690) * 864e5).toISOString();
    rows.push({
      id: "demo-" + i, created_at: created, demo: true,
      full_name: `${fn} ${ln}`, gender: r() < 0.55 ? "Male" : "Female", birth_year: 1984 + Math.floor(r() * 20),
      email: `${fn}.${ln}${i}@example.com`.toLowerCase(), phone: "+232 7" + Math.floor(1e6 + r() * 8e6),
      home_district: pick(SL_DISTRICTS), studies, turkish_level: pick(["Fluent (C1–C2)","Good (B1–B2)","Native-like"]),
      current_country: country, current_city: country === "Sierra Leone" ? pick(["Freetown","Bo","Kenema","Makeni"]) : country === "Türkiye" ? last_.city : "",
      current_status: cur, organization: cur === "seeking" ? "" : pick(["Ministry of Health","Connaught Hospital","Fourah Bay College","Orange SL","UNDP","Njala University","Own business","Ministry of Education","Rokel Commercial Bank","World Vision"]),
      job_title: cur === "seeking" ? "" : pick(["Engineer","Lecturer","Doctor","Programme Officer","Analyst","Consultant","Manager","Teacher"]),
      sector: pick(SECTORS), linkedin: "", support_areas: [pick(["Mentoring new students","Career networking","Events & reunions"])],
      story: "", consent: true, reference_code: "FTG-" + (100000 + i * 7919 % 900000),
    });
  }
  return rows;
}

function demoLoad() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  const rows = seedDemo();
  localStorage.setItem(LS_KEY, JSON.stringify(rows));
  return rows;
}
const demoSave = (rows) => localStorage.setItem(LS_KEY, JSON.stringify(rows));

/* ───────────────────────── Stats ───────────────────────── */
function countBy(items, keyFn, limit = 12) {
  const m = new Map();
  for (const it of items) {
    const k = keyFn(it);
    if (k === undefined || k === null || k === "") continue;
    m.set(k, (m.get(k) || 0) + 1);
  }
  return [...m.entries()].map(([label, count]) => ({ label: String(label), count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label)).slice(0, limit);
}
function uniqueBy(rows, fn) {
  // count each person once per key
  const out = [];
  for (const r of rows) for (const k of new Set(fn(r))) out.push(k);
  return out;
}

export function computeStats(rows) {
  const studies = rows.flatMap((r) => r.studies || []);
  const uniStudies = studies.filter((s) => s.level !== "highschool");
  const has = (r, s) => (r.studies || []).some((x) => x.status === s);
  const yearCounts = countBy(uniqueBy(rows, (r) => (r.studies || []).filter((s) => s.status === "graduated").map((s) => s.end_year)), (x) => x, 100)
    .sort((a, b) => Number(a.label) - Number(b.label));
  return {
    total: rows.length,
    graduated: rows.filter((r) => has(r, "graduated")).length,
    studying: rows.filter((r) => has(r, "studying")).length,
    discontinued: rows.filter((r) => has(r, "discontinued")).length,
    universities: new Set(uniStudies.map((s) => s.university)).size,
    cities: new Set(studies.map((s) => s.city)).size,
    countries: new Set(rows.map((r) => canonCountry(r.current_country)).filter(Boolean)).size, // "Turkey" and "Türkiye" count once
    byCity: countBy(uniqueBy(rows, (r) => (r.studies || []).map((s) => s.city)), (x) => x, 12),
    byUniversity: countBy(uniqueBy(rows, (r) => (r.studies || []).filter((s) => s.level !== "highschool").map((s) => s.university)), (x) => x, 10),
    byYear: yearCounts,
    byCountry: countBy(rows, (r) => r.current_country, 10),
    mapCountries: countBy(rows, (r) => r.current_country, 500),
    byOccupation: countBy(rows, (r) => r.current_status, 10),
    byLevel: countBy(uniqueBy(rows, (r) => (r.studies || []).map((s) => s.level)), (x) => x, 10),
    bySector: countBy(rows.filter((r) => ["employed","self","public"].includes(r.current_status)), (r) => r.sector, 8),
  };
}

/* ───────────────────────── Public API ───────────────────────── */
export async function submitGraduate(record) {
  if (IS_DEMO) {
    const rows = demoLoad();
    if (rows.some((r) => r.email.toLowerCase() === record.email.toLowerCase())) {
      const e = new Error("duplicate"); e.code = "duplicate"; throw e;
    }
    rows.push({ ...record, id: "local-" + Date.now() + "-" + Math.random().toString(36).slice(2), created_at: new Date().toISOString() });
    demoSave(rows);
    await new Promise((r) => setTimeout(r, 700));
    return;
  }
  const client = await sb();
  const { error } = await client.from("graduates").insert(record);
  if (error) {
    if (error.code === "23505") { const e = new Error("duplicate"); e.code = "duplicate"; throw e; }
    throw error;
  }
}

/* Self-service: a graduate opens / edits their own record with email + reference code. */
const sameCode = (a, b) => String(a || "").trim().toUpperCase() === String(b || "").trim().toUpperCase();
export async function getMyRegistration(email, code) {
  if (IS_DEMO) {
    await new Promise((r) => setTimeout(r, 400));
    return demoLoad().find((r) => r.email.toLowerCase() === email.trim().toLowerCase() && sameCode(r.reference_code, code)) || null;
  }
  const client = await sb();
  const { data, error } = await client.rpc("get_registration", { p_email: email, p_code: code });
  if (error) throw error;
  return data;
}
export async function updateMyRegistration(email, code, record) {
  if (IS_DEMO) {
    const rows = demoLoad();
    const r = rows.find((x) => x.email.toLowerCase() === email.trim().toLowerCase() && sameCode(x.reference_code, code));
    if (!r) return false;
    Object.assign(r, record, { email: r.email, reference_code: r.reference_code, updated_at: new Date().toISOString() });
    demoSave(rows);
    await new Promise((res) => setTimeout(res, 600));
    return true;
  }
  const client = await sb();
  const { data, error } = await client.rpc("update_registration", { p_email: email, p_code: code, p_data: record });
  if (error) throw error;
  return data === true;
}

export async function getStats() {
  if (IS_DEMO) return computeStats(demoLoad());
  const client = await sb();
  const { data, error } = await client.rpc("public_stats");
  if (error) throw error;
  // Count spelling variants ("Turkey", "Türkiye") as one country, the same way the map does.
  if (data && Array.isArray(data.mapCountries)) data.countries = mergeCountries(data.mapCountries).length;
  return data;
}

export async function adminSignIn(email, password) {
  if (IS_DEMO) {
    if (password !== CONFIG.DEMO_ADMIN_PASSCODE) throw new Error("Incorrect passcode.");
    sessionStorage.setItem(LS_ADMIN, "1");
    return true;
  }
  const client = await sb();
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);
  const { data: ok } = await client.rpc("is_admin");
  if (!ok) { await client.auth.signOut(); throw new Error("This account is not an FTG-SL administrator."); }
  return true;
}

export async function adminSignOut() {
  if (IS_DEMO) return sessionStorage.removeItem(LS_ADMIN);
  const client = await sb();
  await client.auth.signOut();
}

export async function isAdmin() {
  if (IS_DEMO) return sessionStorage.getItem(LS_ADMIN) === "1";
  const client = await sb();
  const { data: { session } } = await client.auth.getSession();
  if (!session) return false;
  const { data } = await client.rpc("is_admin");
  return !!data;
}

export async function listGraduates() {
  if (IS_DEMO) return demoLoad().slice().sort((a, b) => b.created_at.localeCompare(a.created_at));
  const client = await sb();
  const all = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await client.from("graduates").select("*").order("created_at", { ascending: false }).range(from, from + 999);
    if (error) throw error;
    all.push(...data);
    if (data.length < 1000) break;
  }
  return all;
}

export async function listMasterclass() {
  if (IS_DEMO) return [];
  const client = await sb();
  const all = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await client.from("masterclass_applications").select("*").order("created_at", { ascending: false }).range(from, from + 999);
    if (error) throw error;
    all.push(...data);
    if (data.length < 1000) break;
  }
  return all;
}

export async function deleteGraduate(id) {
  if (IS_DEMO) return demoSave(demoLoad().filter((r) => r.id !== id));
  const client = await sb();
  const { error } = await client.from("graduates").delete().eq("id", id);
  if (error) throw error;
}

export function resetDemo(empty = false) {
  if (!IS_DEMO) return;
  localStorage.setItem(LS_KEY, JSON.stringify(empty ? [] : seedDemo()));
}
