(() => {
"use strict";
const C = window.APP_CONFIG || {};
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

/* Safe DOM builder: text is never parsed as HTML. */
function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "onclick") el.addEventListener("click", v); else el.setAttribute(k, v);
  }
  el.append(...kids.flat().filter((x) => x !== null && x !== undefined && x !== false));
  return el;
}

/* ---------- storage ---------- */
const KEY = { log: "leow.log", plan: "leow.plan", diet: "leow.diet", who: "leow.who" };
function load(k, fallback) {
  try { const v = JSON.parse(localStorage.getItem(k)); return v ?? fallback; } catch { return fallback; }
}
function save(k, v) {
  try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; }
}

/* ---------- tabs ---------- */
const TABS = ["support", "credit", "training", "community", "toolkit"];
function showTab() {
  const id = location.hash.slice(1);
  if (id === "main") return;
  const tab = TABS.includes(id) ? id : "support";
  $$(".tab").forEach((s) => (s.hidden = s.id !== tab));
  $$("nav a").forEach((a) => a.dataset.tab === tab ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  if (tab !== "toolkit") stopBreathing();
  window.scrollTo(0, 0);
}

/* ---------- support ---------- */
const tel = (p) => "tel:" + String(p).replace(/[^\d+]/g, "");
const sms = (p) => "sms:" + String(p).replace(/[^\d+]/g, "");
const link = (label, href, primary) => h("a", { class: "btn" + (primary ? " primary" : ""), href }, label);

function renderSupport() {
  $("#agency").textContent = C.agencyName || "";
  $$(".agency-name").forEach((e) => (e.textContent = C.agencyName || "your agency"));
  $("#crisis").append(...(C.crisisLines || []).map((c) => h("article", { class: "card" },
    h("h3", {}, c.name), h("p", { class: "muted" }, c.detail),
    h("div", { class: "actions" }, link("Call " + c.phone, tel(c.phone), true), c.sms && link("Text " + c.sms, sms(c.sms))))));
  $("#peers").append(...(C.peerSupport || []).map((p) => h("article", { class: "card" },
    p.placeholder && h("span", { class: "badge warn" }, "PLACEHOLDER: not a real number"),
    h("h3", {}, p.name), h("p", { class: "muted" }, p.role), h("p", {}, p.phone),
    h("div", { class: "actions" }, link("Call", tel(p.phone), true), link("Text", sms(p.phone))))));
  $("#counseling").append(...(C.counseling || []).map((c) => h("article", { class: "card" },
    h("h3", {}, c.name), h("div", {}, (c.badges || []).map((b) => h("span", { class: "badge" }, b))),
    h("p", { class: "muted" }, c.detail),
    h("div", { class: "actions" }, link("Call " + c.phone, tel(c.phone), true),
      h("a", { class: "btn", href: c.website, target: "_blank", rel: "noopener noreferrer" }, "Website")))));
  $("#conf-note").textContent = C.confidentialityNote || "";
  $("#family-links").append(...(C.counseling || []).map((c) => link("Call " + c.name, tel(c.phone))));
}

/* ---------- wellness credit ---------- */
const form = $("#credit-form");
const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const entry = () => Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()]));
const status = (msg) => ($("#credit-status").textContent = msg);

function resetForm() {
  form.reset();
  const who = load(KEY.who, {});
  form.elements.name.value = who.name || "";
  form.elements.badge.value = who.badge || "";
  form.elements.date.value = today();
}
function mailtoFor(e) {
  const body = [
    "WELLNESS CREDIT SUBMISSION", "",
    `Officer: ${e.name}`, `Serial/Badge #: ${e.badge}`, `Date: ${e.date}`,
    `Category: ${e.category}`, `Duration/Details: ${e.details}`, `Notes: ${e.notes || "None"}`
  ].join("\r\n");
  const subject = `Wellness Credit: ${e.name} (#${e.badge}), ${e.category}, ${e.date}`;
  return `mailto:${C.wellnessEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
function renderLog() {
  const log = load(KEY.log, []);
  const box = $("#log");
  if (!log.length) { box.replaceChildren(h("p", { class: "muted" }, "No saved entries yet.")); return; }
  box.replaceChildren(h("div", { class: "table-wrap" }, h("table", {},
    h("thead", {}, h("tr", {}, ["Date", "Activity", "Actions"].map((t) => h("th", { scope: "col" }, t)))),
    h("tbody", {}, [...log].sort((a, b) => b.date.localeCompare(a.date)).map((e) => h("tr", {},
      h("td", {}, e.date),
      h("td", {}, h("strong", {}, e.category), h("br"), e.details, e.notes ? h("div", { class: "muted" }, e.notes) : null),
      h("td", {}, h("a", { href: mailtoFor(e) }, "Email"), h("br"), h("br"),
        h("a", { href: "#credit", onclick: (ev) => {
          ev.preventDefault();
          if (confirm("Delete this entry?")) { save(KEY.log, load(KEY.log, []).filter((x) => x.id !== e.id)); renderLog(); }
        } }, "Delete"))))))));
}
form.addEventListener("submit", (ev) => {
  ev.preventDefault();
  const e = { ...entry(), id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6) };
  const ok = save(KEY.log, [...load(KEY.log, []), e]) && save(KEY.who, { name: e.name, badge: e.badge });
  if (ok) { resetForm(); renderLog(); }
  status(ok ? "Saved to your log. It has not been sent." : "Could not save. Storage is blocked (private browsing?).");
});
$("#send-email").addEventListener("click", () => {
  if (!form.reportValidity()) return;
  status("Opening your email app. Press Send there to finish. This does not save to your log.");
  location.href = mailtoFor(entry());
});
$("#clear-all").addEventListener("click", () => {
  if (!confirm("Erase your log, saved plan, diet settings and name from this device?")) return;
  Object.values(KEY).forEach((k) => localStorage.removeItem(k));
  location.reload();
});

/* ---------- workout generator ---------- */
/* Each movement lists [full gym, garage (DB/KB/bar/bands), bodyweight]. */
const EX = {
  squat: ["Back Squat", "Dumbbell Goblet Squat", "Tempo Air Squat"],
  hinge: ["Trap Bar Deadlift", "Dumbbell Romanian Deadlift", "Single-Leg Glute Bridge"],
  lunge: ["Walking Lunge", "Dumbbell Reverse Lunge", "Split Squat"],
  hpush: ["Barbell Bench Press", "Dumbbell Floor Press", "Push-Up"],
  vpush: ["Standing Overhead Press", "Dumbbell Shoulder Press", "Pike Push-Up"],
  hpull: ["Seated Cable Row", "One-Arm Dumbbell Row", "Inverted Row (sturdy bar)"],
  vpull: ["Pull-Up or Lat Pulldown", "Band Pulldown or Pull-Up", "Pull-Up or Towel Door Row"],
  power: ["Hang Power Clean", "Kettlebell Swing", "Squat Jump"],
  carry: ["Farmer Carry", "Suitcase Carry", "Bear Crawl"],
  core: ["Pallof Press", "Band Pallof Press", "Side Plank"],
  core2: ["Hanging Knee Raise", "Dead Bug", "Hollow Hold"],
  arms: ["Cable Curl + Triceps Pressdown", "Dumbbell Curl + Overhead Extension", "Close-Grip Push-Up"],
  calf: ["Standing Calf Raise", "Dumbbell Calf Raise", "Single-Leg Calf Raise"],
  cond: ["Rower or Sled Intervals", "Kettlebell Swing + Shuttle Intervals", "Burpee + Shuttle Intervals"],
  /* back-friendly substitutes */
  lbSquat: ["Leg Press (comfortable range)", "Box Goblet Squat", "Box Squat to Bench"],
  lbHinge: ["Cable Pull-Through", "Band Pull-Through", "Glute Bridge"],
  lbPush: ["Machine Chest Press", "Dumbbell Floor Press", "Incline Push-Up"],
  lbRow: ["Chest-Supported Row", "Incline Bench Dumbbell Row", "Prone Y-T-W Raise"],
  lbLunge: ["Supported Split Squat", "Supported Split Squat", "Supported Split Squat"],
  birddog: ["Bird Dog", "Bird Dog", "Bird Dog"],
  curlup: ["McGill Curl-Up", "McGill Curl-Up", "McGill Curl-Up"],
  walk: ["Incline Treadmill Walk", "Brisk Walk or Bike", "Brisk Walk"]
};
const LIFT_DAYS = {
  fullA: ["Full Body A", ["squat", "hpush", "hpull", "hinge", "core"]],
  fullB: ["Full Body B", ["hinge", "vpush", "vpull", "lunge", "carry"]],
  fullC: ["Full Body C", ["lunge", "hpush", "vpull", "squat", "core2"]],
  upperA: ["Upper A", ["hpush", "hpull", "vpush", "vpull", "arms"]],
  lowerA: ["Lower A", ["squat", "hinge", "lunge", "calf", "core"]],
  upperB: ["Upper B", ["vpush", "vpull", "hpush", "hpull", "arms"]],
  lowerB: ["Lower B", ["hinge", "squat", "lunge", "carry", "core2"]]
};
const SPLITS = { 2: ["fullA", "fullB"], 3: ["fullA", "fullB", "fullC"], 4: ["upperA", "lowerA", "upperB", "lowerB"], 5: ["upperA", "lowerA", "upperB", "lowerB", "fullC"] };
const WEEKDAYS = { 2: ["Day 1", "Day 3"], 3: ["Day 1", "Day 3", "Day 5"], 4: ["Day 1", "Day 2", "Day 4", "Day 5"], 5: ["Day 1", "Day 2", "Day 3", "Day 5", "Day 6"] };
const MAIN = ["squat", "hinge", "hpush", "vpush", "hpull", "vpull", "lunge"];
const ex = (name, rx, rest) => ({ name, rx, rest });

function liftRx(goal, slot, index, equip) {
  if (slot === "carry") return ["3 × 40 m", "60s"];
  if (slot === "core" || slot === "core2") return ["3 × 8–12/side or 20–40s", "45s"];
  if (equip === "body") {
    if (goal === "strength") return index < 2 ? ["5 × 4–8, hardest variation, 3s lowering", "2 min"] : ["3 × 6–10", "90s"];
    return ["4 × 10–20, stop 1–2 reps short of failure", "60–90s"];
  }
  if (goal === "strength") return index < 2 ? ["5 × 3–5", "2–3 min"] : ["3 × 6–8", "90s"];
  return index < 2 ? ["4 × 8–10", "90s"] : ["3 × 10–15", "60s"];
}

function buildPlan(goal, days, equip) {
  const i = { gym: 0, garage: 1, body: 2 }[equip];
  const E = (k) => EX[k][i];
  const warm = ex("Warm-up: easy cardio + dynamic mobility", "8 min", "n/a");
  let sessions;

  if (goal === "strength" || goal === "hypertrophy") {
    sessions = SPLITS[days].map((key) => {
      const [title, slots] = LIFT_DAYS[key];
      const list = slots.map((s, n) => ex(E(s), ...liftRx(goal, s, MAIN.includes(s) ? n : 9, equip)));
      if (goal === "strength") list.unshift(ex(key.startsWith("upper") ? (i === 2 ? "Explosive Push-Up" : "Med Ball or Band Chest Throw") : E("power"), "4 × 3–5, move fast", "90s"));
      return { title, list: [warm, ...list] };
    });
  } else if (goal === "tactical") {
    const circuit = (title, a, b, c, finisher) => ({ title, list: [warm,
      ex(E(a), "4 × 6–8", "90s"),
      ex("Circuit: " + E(b), "4 rounds × 10–12", "15s"),
      ex("Circuit: " + E(c), "4 rounds × 10–12", "15s"),
      ex("Circuit: " + E("carry"), "4 rounds × 40 m", "90s after round"),
      finisher] });
    const bank = [
      circuit("Strength + Carry", "squat", "hpush", "hpull", ex(E("cond"), "8 × 20s hard", "40s")),
      circuit("Work Capacity", "hinge", "vpush", "lunge", ex("Sprint Intervals", "6 × 100 m", "60–90s")),
      circuit("Pursuit & Control", "power", "vpull", "hpush", ex(E("cond"), "5 × 60s", "60s")),
      { title: "Aerobic Base", list: [ex("Zone 2 run, ruck or bike (conversational pace)", "35–45 min", "n/a"), ex(E("core"), "3 × 30s/side", "30s")] },
      circuit("Full Body Grinder", "lunge", "hpull", "squat", ex(E("cond"), "10 min steady rounds", "as needed"))
    ];
    sessions = bank.slice(0, days);
  } else if (goal === "endurance") {
    const run = (title, name, rx, rest) => ({ title, list: [ex("Warm-up jog + drills", "10 min", "n/a"), ex(name, rx, rest), ex("Cool-down walk", "5 min", "n/a")] });
    const strength = { title: "Runner Strength", list: [warm, ...["lunge", "hinge", "calf", "hpull", "hpush", "core"].map((s) => ex(E(s), "3 × 8–12", "60s"))] };
    const easy = run("Easy Run", "Conversational-pace run", "30–40 min", "n/a");
    const intervals = run("Intervals", "400 m at hard but controlled effort", "6–8 reps", "90s jog");
    const tempo = run("Tempo Run", "Comfortably hard, steady", "20 min", "n/a");
    const long = run("Long Run", "Easy pace; add no more than about 10% per week", "45–70 min", "n/a");
    sessions = { 2: [intervals, long], 3: [intervals, strength, long], 4: [intervals, strength, tempo, long], 5: [intervals, strength, easy, tempo, long] }[days];
  } else {
    const a = { title: "Trunk Stability + Legs", list: ["curlup", "birddog", "lbSquat", "lbHinge", "core"].map((s, n) => ex(E(s), n < 2 ? "3 × 5 holds of 8–10s/side" : "3 × 8–12, pain-free", "60s")) };
    const b = { title: "Supported Upper Body", list: ["birddog", "lbPush", "lbRow", "carry", "curlup"].map((s) => ex(E(s), s === "carry" ? "3 × 30 m, light, tall posture" : "3 × 8–12, pain-free", "60s")) };
    const c = { title: "Hips + Single Leg", list: ["curlup", "lbLunge", "lbHinge", "lbRow", "core"].map((s) => ex(E(s), "3 × 8–10/side", "60s")) };
    const d = { title: "Low-Impact Conditioning", list: [ex(E("walk"), "25–35 min", "n/a"), ex(E("birddog"), "2 × 6/side", "30s"), ex("Hip flexor and hamstring mobility", "2 × 30s/side", "n/a")] };
    sessions = { 2: [a, b], 3: [a, b, c], 4: [a, b, c, d], 5: [a, b, d, c, d] }[days];
  }
  return { goal, days, equip, sessions: sessions.map((s, n) => ({ ...s, day: WEEKDAYS[days][n] })) };
}

const label = (f, name, value) => [...f.elements[name].options].find((o) => o.value === String(value))?.text || value;
const wf = $("#workout-form");
let draft = null;

function renderPlan(plan, saved) {
  const btn = h("button", { class: "btn primary", type: "button", onclick: () => {
    if (save(KEY.plan, plan)) renderPlan(plan, true); else alert("Storage is blocked on this device.");
  } }, saved ? "Saved as active plan ✓" : "Save as Active Plan");
  const note = plan.goal === "lowback" ? "Keep effort moderate and pain-free. See a clinician or physical therapist for current or recurring back pain."
    : "Leave 1–3 reps in reserve. Add a rep or a little load when all sets feel solid.";
  $("#plan").replaceChildren(h("div", { class: "stack" },
    h("h2", {}, `${saved ? "Active plan: " : ""}${label(wf, "goal", plan.goal)} · ${plan.days} days · ${label(wf, "equip", plan.equip)}`),
    h("p", { class: "muted" }, note),
    plan.sessions.map((s, n) => {
      const d = h("details", {}, h("summary", {}, `${s.day}: ${s.title}`),
        s.list.map((x) => h("div", { class: "ex" }, h("span", {}, x.name), h("span", {}, `${x.rx} · rest ${x.rest}`))));
      d.open = n === 0;
      return d;
    }),
    h("div", { class: "actions" }, btn)));
}
wf.addEventListener("submit", (ev) => {
  ev.preventDefault();
  const f = new FormData(wf);
  draft = buildPlan(f.get("goal"), Number(f.get("days")), f.get("equip"));
  renderPlan(draft, false);
  $("#plan").scrollIntoView({ behavior: "smooth" });
});

/* ---------- nutrition generator ---------- */
/* kcal per lb, protein g per lb */
const GOALS = { loss: [12, 1.0], maintain: [15, 0.8], gain: [17, 0.9] };
const r5 = (n) => Math.round(n / 5) * 5;
function macros(goal, lbs) {
  const [kpl, ppl] = GOALS[goal];
  const kcal = Math.round((lbs * kpl) / 50) * 50;
  const protein = r5(Math.min(lbs * ppl, 240));
  const fat = r5((kcal * 0.27) / 9);
  const carbs = r5((kcal - protein * 4 - fat * 9) / 4);
  return { kcal, protein, carbs, fat };
}
/* [time, name, share of day, portable food idea] */
const MEALS = {
  day: [
    ["05:00", "Pre-shift breakfast", .25, "Overnight oats, Greek yogurt or whey, berries, nuts"],
    ["09:30", "Patrol-bag snack", .15, "Jerky or shelf-stable protein shake, banana, almonds"],
    ["12:30", "Lunch (cooler)", .25, "Chicken and rice bowl or turkey wrap, vegetables, avocado"],
    ["15:30", "Late-shift snack", .10, "Tuna pouch with crackers, apple"],
    ["18:30", "Dinner at home", .25, "Lean meat or tofu, potatoes or rice, large serving of vegetables, olive oil"]],
  swing: [
    ["10:00", "Wake-up meal", .25, "Eggs, toast, fruit, avocado"],
    ["13:30", "Pre-shift meal", .25, "Chicken or bean burrito bowl with vegetables"],
    ["17:30", "Patrol-bag meal", .20, "Turkey wrap, baby carrots, nuts"],
    ["21:00", "Patrol-bag snack", .15, "Protein shake, banana, trail mix"],
    ["00:30", "Light post-shift meal", .15, "Cottage cheese or Greek yogurt, oats or fruit"]],
  night: [
    ["16:00", "Wake-up meal", .25, "Eggs or egg whites, oats, fruit, nuts"],
    ["20:00", "Pre-shift meal", .30, "Lean meat or tofu, rice or potatoes, vegetables, olive oil"],
    ["00:00", "Mid-shift cooler meal", .20, "Chicken salad wrap, snap peas, fruit"],
    ["03:30", "Light patrol-bag snack", .10, "Greek yogurt or shake, small handful of almonds; no more caffeine"],
    ["07:30", "Small pre-sleep meal", .15, "Cottage cheese or soy yogurt, toast or banana"]]
};
const SHIFT_TIPS = {
  day: "Assumes about 06:00–16:00. Front-load water and taper in the evening.",
  swing: "Assumes about 14:00–00:00. Keep caffeine before about 19:00 and the last meal light.",
  night: "Assumes about 21:00–07:00, sleeping about 08:00–15:00. Keep caffeine before about 02:00 and eat lighter after 00:00."
};
const df = $("#diet-form");
function renderDiet({ goal, weight, shift }) {
  const m = macros(goal, weight);
  const box = (v, t) => h("div", {}, h("b", {}, String(v)), t);
  $("#diet").replaceChildren(h("div", { class: "stack" },
    h("h2", {}, `Daily targets · ${label(df, "goal", goal)}`),
    h("div", { class: "macros" }, box(m.kcal, "kcal"), box(m.protein + "g", "protein"), box(m.carbs + "g", "carbs"), box(m.fat + "g", "fat")),
    h("h2", {}, `Sample day · ${label(df, "shift", shift)}`),
    h("p", { class: "muted" }, SHIFT_TIPS[shift] + " Per-meal numbers are targets; size portions using food labels. Swap for allergies and preferences. Use a cooler with ice packs for perishables."),
    MEALS[shift].map(([time, name, share, food]) => h("article", { class: "card" },
      h("h3", {}, `${time} · ${name}`), h("p", {}, food),
      h("p", { class: "muted" }, `Target: ~${r5(m.kcal * share)} kcal · ${r5(m.protein * share)}g P · ${r5(m.carbs * share)}g C · ${r5(m.fat * share)}g F`)))));
}
df.addEventListener("submit", (ev) => {
  ev.preventDefault();
  const f = new FormData(df);
  const prefs = { goal: f.get("goal"), weight: Number(f.get("weight")), shift: f.get("shift") };
  save(KEY.diet, prefs);
  renderDiet(prefs);
});
$$(".seg button").forEach((b) => b.addEventListener("click", () => {
  $$(".seg button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  $("#sub-workout").hidden = b.dataset.sub !== "workout";
  $("#sub-nutrition").hidden = b.dataset.sub !== "nutrition";
}));

/* ---------- community + .ics ---------- */
const icsText = (s = "") => String(s).replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const icsTime = (date, time) => date.replace(/-/g, "") + "T" + time.replace(":", "") + "00";
/* RFC 5545: lines are folded at 75 octets or fewer. */
function fold(line) {
  const enc = new TextEncoder();
  let out = "", len = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (len + n > 74) { out += "\r\n "; len = 1; }
    out += ch; len += n;
  }
  return out;
}
function downloadICS(e) {
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Officer Wellness//EN", "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
    `UID:${e.id}@officer-wellness`, `DTSTAMP:${stamp}`,
    `DTSTART:${icsTime(e.date, e.start)}`, `DTEND:${icsTime(e.date, e.end)}`,
    `SUMMARY:${icsText(e.title)}`, `LOCATION:${icsText(e.location)}`, `DESCRIPTION:${icsText(e.description)}`,
    "END:VEVENT", "END:VCALENDAR"].map(fold).join("\r\n") + "\r\n";
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  const a = h("a", { href: url, download: `${e.id}.ics` });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
function renderEvents() {
  const upcoming = (C.events || []).filter((e) => e.date >= today()).sort((a, b) => a.date.localeCompare(b.date));
  const nice = (d) => new Date(d + "T12:00").toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
  $("#events").replaceChildren(...(upcoming.length ? upcoming.map((e) => h("article", { class: "card" },
    h("h3", {}, e.title), h("p", {}, `${nice(e.date)} · ${e.start}–${e.end}`),
    h("p", { class: "muted" }, `📍 ${e.location}`), h("p", {}, e.description),
    h("div", { class: "actions" }, h("button", { class: "btn", type: "button", onclick: () => downloadICS(e) }, "Add to Calendar (.ics)"))))
    : [h("p", {}, "No upcoming events posted.")]));
}

/* ---------- box breathing ---------- */
const PHASES = [["Inhale", 1], ["Hold", 1], ["Exhale", .55], ["Hold", .55]];
let timer = null, started = 0, wake = null;
function tick() {
  const s = Math.floor((Date.now() - started) / 1000);
  const [name, scale] = PHASES[Math.floor(s / 4) % 4];
  if ($("#phase").textContent !== name || s % 4 === 0) {
    $("#phase").textContent = name;
    $("#orb").style.transform = `scale(${scale})`;
  }
  $("#count").textContent = 4 - (s % 4);
  $("#rounds").textContent = `Round ${Math.floor(s / 16) + 1}`;
}
async function startBreathing() {
  started = Date.now();
  $("#breathe-btn").textContent = "Stop";
  $("#phase").textContent = "";
  tick();
  timer = setInterval(tick, 200);
  try { wake = await navigator.wakeLock?.request("screen"); } catch { /* optional */ }
  if (!timer) { wake?.release(); wake = null; }
}
function stopBreathing() {
  if (!timer) return;
  clearInterval(timer);
  timer = null;
  wake?.release(); wake = null;
  $("#breathe-btn").textContent = "Start";
  $("#phase").textContent = "Ready";
  $("#count").textContent = "4";
  $("#orb").style.transform = "";
}
$("#breathe-btn").addEventListener("click", () => (timer ? stopBreathing() : startBreathing()));

/* ---------- init ---------- */
renderSupport();
resetForm();
renderLog();
renderEvents();
const savedPlan = load(KEY.plan, null);
if (savedPlan) {
  for (const k of ["goal", "days", "equip"]) wf.elements[k].value = String(savedPlan[k]);
  renderPlan(savedPlan, true);
}
const savedDiet = load(KEY.diet, null);
if (savedDiet) {
  for (const k of ["goal", "weight", "shift"]) df.elements[k].value = savedDiet[k];
  renderDiet(savedDiet);
}
window.addEventListener("hashchange", showTab);
showTab();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
