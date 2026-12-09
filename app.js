const state = {
  idx: null,
  current: "",
  data: {},
  day: "",
  course: "",
  query: "",
};

const $ = (sel) => document.querySelector(sel);
const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (ch) =>
  ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[ch]));
const plural = (n, one, many) => `${n} ${n === 1 ? one : (many || one + "s")}`;

function shortDate(value) {
  if (!value) return "—";
  const d = new Date(value + "T12:00:00");
  return d.toLocaleDateString("en-GB", {day: "numeric", month: "short"});
}
function longDate(value) {
  const d = new Date(value + "T12:00:00");
  return d.toLocaleDateString("en-GB",
    {weekday: "long", day: "numeric", month: "long", year: "numeric"});
}
function stamp(value) {
  if (!value) return "";
  const d = new Date(value);
  if (isNaN(d)) return "";
  return d.toLocaleTimeString("en-GB", {hour: "2-digit", minute: "2-digit"});
}
function heat(days) {
  return days <= 3 ? "h1" : days <= 6 ? "h3" : "h5";
}
function resultClass(runner) {
  if (!runner.result) return "";
  if (runner.pos === 1) return "won";
  if (runner.pos >= 2 && runner.pos <= 3) return "placed";
  if (runner.pos > 3) return "ran";
  return "casualty";
}
function runnerClass(runner) {
  if (runner.pos === 1) return "won";
  if (runner.pos >= 2 && runner.pos <= 3) return "placed";
  if (runner.status === "DOUBTFUL") return "doubtful";
  return "";
}

async function getIndex() {
  const r = await fetch("data/index.json", {cache: "no-store"});
  if (!r.ok) throw new Error("no index");
  return r.json();
}
async function getDay(dstr) {
  if (state.data[dstr]) return state.data[dstr];
  const r = await fetch(`data/${dstr}.json`, {cache: "no-store"});
  if (!r.ok) throw new Error(`no data for ${dstr}`);
  const json = await r.json();
  state.data[dstr] = json;
  return json;
}

function renderDayStrip() {
  const el = $("#days");
  const days = (state.idx && state.idx.days) || [];
  el.innerHTML = days.map((dstr) => {
    const count = (state.idx.horses || {})[dstr] || 0;
    return `<button class="day ${dstr === state.current ? "on" : ""}" data-d="${dstr}"
      title="${esc(longDate(dstr))}">${esc(shortDate(dstr))}${count ? '<span class="dot"></span>' : ""}</button>`;
  }).join("");
  el.querySelectorAll(".day").forEach((btn) =>
    btn.addEventListener("click", () => selectDay(btn.dataset.d)));
}

function renderSummary(day) {
  const c = day.counts || {};
  $("#summary").innerHTML = [
    `<span class="chip hot"><b>${c.horses || 0}</b> ${(c.horses === 1) ? "horse" : "horses"}</span>`,
    `<span class="chip"><b>${c.races || 0}</b> ${(c.races === 1) ? "race" : "races"}</span>`,
    `<span class="chip"><b>${c.meetings || 0}</b> ${(c.meetings === 1) ? "meeting" : "meetings"}</span>`,
    c.doubtful ? `<span class="chip">${c.doubtful} doubtful</span>` : "",
  ].join("");
}

function renderDayFilter(day) {
  const counts = (day.counts && day.counts.by_day) || {};
  const max = (day.rule && day.rule.max_days) || 5;
  let html = `<button class="fchip ${state.day ? "" : "on"}" data-day=""
    aria-pressed="${state.day ? "false" : "true"}">All <b>${(day.counts || {}).horses || 0}</b></button>`;
  for (let n = 1; n <= max; n++) {
    const count = counts[String(n)] || 0;
    html += `<button class="fchip ${state.day === String(n) ? "on" : ""} ${count ? "" : "zero"}"
      data-day="${n}" aria-pressed="${state.day === String(n) ? "true" : "false"}">${n}d <b>${count}</b></button>`;
  }
  const el = $("#dayfilter");
  el.innerHTML = html;
  el.querySelectorAll(".fchip").forEach((btn) =>
    btn.addEventListener("click", () => {
      state.day = btn.dataset.day;
      render();
    }));
}

function renderCourses(day) {
  const select = $("#course");
  const meetings = [...new Set((day.races || []).map((r) => r.meeting))].sort();
  if (state.course && !meetings.includes(state.course)) state.course = "";
  select.innerHTML = `<option value="">All courses</option>` +
    meetings.map((m) => `<option value="${esc(m)}">${esc(m)}</option>`).join("");
  select.value = state.course;
  select.onchange = () => {
    state.course = select.value;
    render();
  };
}

function runnerHtml(runner) {
  const lto = runner.last_run;
  const cls = runnerClass(runner);
  const res = runner.result
    ? `<span class="res ${resultClass(runner)}">${esc(runner.result)}</span>` : "";
  const status = runner.status === "DOUBTFUL"
    ? `<span class="tag doubtful">doubtful</span>` : "";
  const cloth = runner.cloth ? `<span class="cloth">${runner.cloth}</span>` : "";
  const form = runner.form ? `<span class="form">${esc(runner.form)}</span>` : "";
  const multi = runner.runs_window > 1
    ? `<span class="tag multi">${runner.runs_window} runs in window</span>` : "";

  let ltoHtml;
  if (lto) {
    const bits = [];
    if (lto.result) {
      const good = lto.pos === 1 ? " class=\"good\"" : "";
      bits.push(`<b${good}>${esc(lto.result)}${lto.runners ? "/" + lto.runners : ""}</b>`);
    } else {
      bits.push("ran");
    }
    if (lto.meeting) bits.push(esc(lto.meeting));
    if (lto.distance) bits.push(esc(lto.distance));
    if (lto.date) bits.push(esc(shortDate(lto.date)));
    if (lto.odds) bits.push(esc(lto.odds));
    const title = lto.comment ? ` title="${esc(lto.comment)}"` : "";
    ltoHtml = `<div class="rline3"${title}><span class="lto">LTO</span> ${bits.join(" · ")}${multi}</div>`;
  } else {
    ltoHtml = `<div class="rline3"><span class="lto">LTO</span> details unavailable${multi}</div>`;
  }

  const people = [runner.trainer, runner.jockey]
    .filter(Boolean)
    .filter((p) => !/^non[\s-]?runner$/i.test(p))
    .join(" · ");

  return `<div class="runner ${cls}">
    <div class="daybadge ${heat(runner.days)}" title="Ran ${runner.days} ${runner.days === 1 ? "day" : "days"} ago">
      ${runner.days}<span>d</span>
    </div>
    <div class="rbody">
      <div class="rline1">${cloth}<b>${esc(runner.horse)}</b>${form}
        ${status}${res}<span class="odds">${esc(runner.odds || "—")}</span>
      </div>
      ${people ? `<div class="rline2">${esc(people)}</div>` : ""}
      ${ltoHtml}
    </div>
  </div>`;
}

function raceHtml(race) {
  const country = race.country
    ? `<span class="country ${race.country === "IRE" ? "ire" : ""}">${esc(race.country)}</span>` : "";
  const meta = [race.distance, race.class ? `Cl ${race.class}` : ""]
    .filter(Boolean).join(" · ");
  const sub = [`${race.runners.length} of ${race.runners_total || "?"} runners`,
    race.going].filter(Boolean).map(esc).join(" · ");
  return `<section class="race">
    <div class="rhead">
      <span class="rtime">${esc(race.time)}</span>
      <span class="rplace">${esc(race.meeting)}</span>${country}
      <span class="rmeta">${esc(meta)}</span>
    </div>
    ${race.name ? `<div class="rname">${esc(race.name)}</div>` : ""}
    <div class="rsub">${sub}</div>
    ${race.runners.map(runnerHtml).join("")}
  </section>`;
}

function render() {
  const day = state.data[state.current];
  if (!day) {
    $("#races").innerHTML = `<div class="none">Could not load this day's card.</div>`;
    return;
  }
  $("#dchip").textContent = shortDate(day.date);
  $("#dchip").title = longDate(day.date);
  renderSummary(day);
  renderDayFilter(day);
  renderCourses(day);

  const query = state.query.trim().toLowerCase();
  const races = (day.races || []).map((race) => {
    let runners = race.runners || [];
    if (state.day) runners = runners.filter((r) => String(r.days) === state.day);
    if (query) {
      const raceText = [race.name, race.meeting, race.country, race.distance]
        .join(" ").toLowerCase();
      runners = runners.filter((r) =>
        [r.horse, r.trainer, r.jockey, race.name, race.meeting]
          .join(" ").toLowerCase().includes(query) || raceText.includes(query));
    }
    return {...race, runners};
  }).filter((race) => {
    if (!race.runners.length) return false;
    return !state.course || race.meeting === state.course;
  });

  const box = $("#races");
  if (!races.length) {
    const filters = state.day || state.course || query;
    box.innerHTML = filters
      ? `<div class="none">No runners match these filters.</div>`
      : `<div class="none"><b>None today.</b><br>No horse on the UK &amp; Ireland cards ran in the last five days.</div>`;
  } else {
    box.innerHTML = races.map(raceHtml).join("");
  }

  const updated = stamp(day.generated);
  $("#stamp").textContent = updated
    ? `data updated ${updated} · ${longDate(day.date)}`
    : "";
}

async function selectDay(dstr) {
  state.current = dstr;
  state.day = "";
  state.course = "";
  state.query = "";
  $("#search").value = "";
  renderDayStrip();
  try {
    await getDay(dstr);
    render();
  } catch (e) {
    $("#races").innerHTML = `<div class="none">Could not load ${esc(shortDate(dstr))}.</div>`;
  }
}

async function load() {
  const btn = $("#reload");
  btn.classList.add("spin");
  try {
    state.idx = await getIndex();
    if (!state.idx.days || !state.idx.days.length) throw new Error("empty index");
    if (!state.current || !state.idx.days.includes(state.current)) {
      state.current = state.idx.latest || state.idx.days[0];
    }
    renderDayStrip();
    await getDay(state.current);
    render();
    $("#offline").classList.remove("show");
  } catch (e) {
    $("#offline").classList.add("show");
    $("#races").innerHTML = `<div class="none">No downloaded card yet.<br>Connect once to load today's runners.</div>`;
  }
  btn.classList.remove("spin");
}

$("#reload").addEventListener("click", () => {
  state.data = {};
  state.idx = null;
  load();
});
$("#search").addEventListener("input", (e) => {
  state.query = e.target.value;
  render();
});

let deferredInstall = null;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredInstall = e;
  $("#installBtn").style.display = "";
});
$("#installBtn").addEventListener("click", () => {
  if (deferredInstall) {
    deferredInstall.prompt();
    deferredInstall = null;
    $("#installBtn").style.display = "none";
  }
});
if (window.matchMedia && !matchMedia("(display-mode: standalone)")) {
  setTimeout(() => {
    if (!deferredInstall) $("#installBanner").classList.add("show");
  }, 2500);
}

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js?v=" + Date.now(),
    {updateViaCache: "none"}).catch(() => {});
}

load();
