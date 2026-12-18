/* WARDEN Datapad
   Data lives in data/meta.json (settings + category list) and one JSON file per category.
   See README.md for the record format. */

"use strict";

let META = {};
const DATA = {};      // categoryId -> array of records
const CATS = {};      // categoryId -> category settings from meta.json

const $ = sel => document.querySelector(sel);
const content = $("#content");
const nav = $("#nav");
const search = $("#search");
const count = $("#count");
const breadcrumbs = $("#breadcrumbs");

const IMAGE_EXTENSIONS = ["webp", "jpg", "jpeg", "png"];
const ICON_PLAY = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5v11l9-5.5z"/></svg>`;
const ICON_PAUSE = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 2.5h3v11h-3zM9.5 2.5h3v11h-3z"/></svg>`;
const DETAIL_FIELDS = [
  ["voice", "VOICE"], ["manner", "MANNER"], ["wants", "WANTS"], ["offers", "OFFERS"],
  ["deal", "STANDING ARRANGEMENT"], ["canTalkAbout", "CAN TALK ABOUT"], ["tip", "FIELD TIP"], ["notes", "NOTES"]
];

/* ---------- Loading ---------- */

async function load() {
  try {
    META = await getJSON("data/meta.json");
    const files = await Promise.all(META.categories.map(c => getJSON(c.file)));
    META.categories.forEach((c, i) => { CATS[c.id] = c; DATA[c.id] = files[i] || []; });
    applyMeta();
    buildNav();
    route();
    window.addEventListener("hashchange", route);
    runBoot();
  } catch (err) {
    content.innerHTML = `<div class="error">DATABASE LOAD FAILURE // ${esc(err.message)}</div>`;
    $("#boot").classList.add("hidden");
  }
}

async function getJSON(path) {
  const r = await fetch(path, { cache: "no-cache" });
  if (!r.ok) throw new Error(`${path}: ${r.status}`);
  return r.json();
}

function applyMeta() {
  $("#node").textContent = META.node || "08-29";
  $("#brandName").textContent = META.systemName || "WARDEN";
  $("#bootLogo").textContent = META.bootLogo || "Loading Class: " + (META.systemName || "WARDEN");
  $("#session").textContent = "SESSION: " + (META.session ?? "--");
  $("#sync").textContent = "LAST SYNC: " + (META.lastSync || "UNKNOWN");
  $("#build").textContent = META.build || "1.0";
}

function runBoot() {
  const boot = $("#boot");
  const target = $("#bootLines");
  const lines = META.bootLines || [];
  let i = 0;
  (function next() {
    if (i < lines.length) {
      const line = document.createElement("div");
      line.textContent = "> " + lines[i++];
      target.appendChild(line);
      setTimeout(next, 180);
    } else {
      setTimeout(() => boot.classList.add("hidden"), 350);
    }
  })();
}

/* ---------- Helpers ---------- */

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}

/* Text formatting used everywhere in records:
   {{record-id}} or {{record-id|label}}  -> link to another record
   [[REDACTED]]                          -> redaction bar
   **bold**                              -> bold */
function fmt(text) {
  return esc(text)
    .replace(/\[\[REDACTED\]\]/g, '<span class="redact" aria-label="redacted"></span>')
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\{\{([a-z0-9-]+)(?:\|([^}]+))?\}\}/g, (m, id, label) => {
      const rec = find(id);
      const text = label || (rec ? rec.name : id);
      return rec ? `<a class="xref" href="${href(rec.cat, rec.id)}">${text}</a>` : text;
    });
}

function paragraphs(v) {
  return (Array.isArray(v) ? v : [v]).filter(Boolean).map(p => `<p>${fmt(p)}</p>`).join("");
}

function labelFor(key) { return key.replace(/([A-Z])/g, " $1").toUpperCase(); }
function href(cat, id) { return id ? `#/${cat}/${id}` : `#/${cat}`; }
function visibleCats() { return META.categories.filter(c => DATA[c.id].length); }
function all() { return visibleCats().flatMap(c => DATA[c.id].map(x => ({ ...x, cat: c.id }))); }
function find(id) { return all().find(x => x.id === id); }

function setTitle(title, intro, label) {
  $("#title").textContent = title;
  $("#intro").textContent = intro;
  $("#heroLabel").textContent = label || "FIELD DATAPAD // CREWMEMBER";
  document.title = `${META.systemName || "WARDEN"} // ${title}`;
}

function setBreadcrumb(parts) {
  breadcrumbs.innerHTML = parts.map(([text, link], i) => {
    const last = i === parts.length - 1;
    const inner = last || !link ? `<span class="${last ? "current" : ""}">${esc(text)}</span>` : `<a href="${link}">${esc(text)}</a>`;
    return inner + (last ? "" : "<em>›</em>");
  }).join("");
}

function setActiveNav(cat) {
  nav.querySelectorAll("a").forEach(a => a.classList.toggle("active", a.dataset.cat === cat));
}

/* Update flags. A record shows NEW / UPDATED for META.flagWindow sessions after flagSession.
   pinnedFlag (e.g. Monarch's COMPROMISED) always shows. */
function flagOf(x) {
  if (x.pinnedFlag) return x.pinnedFlag;
  if (!x.flag || x.flagSession == null) return "";
  const window = META.flagWindow ?? 1;
  return META.session - x.flagSession < window ? x.flag : "";
}

const KNOWLEDGE_CLASS = { KNOWN: "known", PARTIAL: "partial", UNVERIFIED: "unverified", CLASSIFIED: "classified", REFERENCE: "reference" };
const FLAG_CLASS = { NEW: "new", UPDATED: "updated", COMPROMISED: "compromised" };

function badge(text, cls = "") { return `<span class="badge ${cls}">${esc(text)}</span>`; }
function badges(x) {
  const f = flagOf(x);
  const k = x.knowledge || (CATS[x.cat]?.layout === "reference" ? "REFERENCE" : "UNKNOWN");
  return badge(k, KNOWLEDGE_CLASS[k]) + (f ? badge(f, FLAG_CLASS[f]) : "") + (tracksOf(x).length ? badge("AUDIO", "audio") : "");
}

/* ---------- Views ---------- */

function buildNav() {
  nav.innerHTML = `<a href="#/" data-cat="overview">OVERVIEW</a>` +
    visibleCats().map(c => `<a href="${href(c.id)}" data-cat="${c.id}">${esc(c.label)}<span class="nav-count">${DATA[c.id].length}</span></a>`).join("");
}

function route() {
  const [path, query] = location.hash.replace(/^#\/?/, "").split("?");
  const [cat, id] = path.split("/").map(decodeURIComponent);
  const region = new URLSearchParams(query || "").get("r");
  if (search.value) { search.value = ""; }
  if (cat && DATA[cat] && id) return entry(cat, id);
  if (cat && DATA[cat]) return category(cat, region);
  overview();
}

/* Regions: meta.regions lists {id, label}; records carry "region": id. */
function regionLabel(id) { return (META.regions || []).find(r => r.id === id)?.label || ""; }

function card(x) {
  const c = CATS[x.cat];
  const special = [x.special === "monarch" ? "monarch-card" : "", x.deceased ? "deceased" : ""].join(" ");
  const extra = c.layout === "rumor" ? `<p class="rumor-quote">“${fmt(x.quote)}”</p>` : "";
  return `<a class="card ${special}" href="${href(x.cat, x.id)}">
    <div class="meta">${esc(x.recordId || "")} // ${esc(c.label)}${x.region ? ` // <span class="region-tag">${esc(regionLabel(x.region))}</span>` : ""}</div>
    <h3>${esc(x.name)}</h3>
    <div class="subtitle">${fmt(x.subtitle || "")}</div>${extra}
    <div class="card-badges">${badges(x)}</div>
  </a>`;
}

function overview() {
  setActiveNav("overview");
  setBreadcrumb([["DATAPAD", "#/"], ["OVERVIEW"]]);
  setTitle(META.campaignTitle || "FIELD CREW NETWORK", META.intro || "The Crew's Ongoing Observations and Recordings.");
  count.textContent = "";
  const recent = all().filter(flagOf).sort((a, b) => (b.flagSession ?? 999) - (a.flagSession ?? 999));
  content.innerHTML = `
    <div class="section">RECENT INTELLIGENCE</div>
    <div class="recent-strip">${recent.length ? recent.map(x => `
      <a class="recent ${FLAG_CLASS[flagOf(x)] || ""}" href="${href(x.cat, x.id)}">
        <div class="recent-state">${esc(flagOf(x))}</div>
        <div><strong>${esc(x.name)}</strong><small>${x.flagSession != null ? "SESSION " + esc(x.flagSession) : "STANDING ALERT"} // ${esc(CATS[x.cat].label)}</small></div>
      </a>`).join("") : `<div class="muted">NO RECENT FIELD UPDATES</div>`}
    </div>
    <div class="section">DATABASE INDEX</div>
    <div class="grid">${visibleCats().map(c => `
      <a class="card index-card" href="${href(c.id)}">
        <div class="meta">ARCHIVE</div>
        <h3>${esc(c.label)}</h3>
        <p>${esc(c.blurb || "")}</p>
        <div class="card-badges">${badge(DATA[c.id].length + " RECORD" + (DATA[c.id].length === 1 ? "" : "S"))}</div>
      </a>`).join("")}
    </div>`;
  window.scrollTo(0, 0);
}

function category(cat, region) {
  const c = CATS[cat];
  const allRecs = DATA[cat].map(x => ({ ...x, cat }));
  const regions = (META.regions || []).filter(r => allRecs.some(x => x.region === r.id));
  if (region && !regions.some(r => r.id === region)) region = null;
  const recs = region ? allRecs.filter(x => x.region === region) : allRecs;
  setActiveNav(cat);
  setBreadcrumb([["DATAPAD", "#/"], [c.label, region ? href(cat) : null], ...(region ? [[regionLabel(region)]] : [])].map(p => p[1] === null ? [p[0]] : p));
  setTitle(c.label, c.blurb || `${recs.length} indexed record(s). Select an entry to access the crew network.`);
  count.textContent = `${recs.length} RECORDS`;
  const filters = regions.length > 1 ? `<div class="filters">
    <a class="filter ${region ? "" : "active"}" href="${href(cat)}">ALL</a>
    ${regions.map(r => `<a class="filter ${region === r.id ? "active" : ""}" href="${href(cat)}?r=${r.id}">${esc(r.label)}</a>`).join("")}
  </div>` : "";
  content.innerHTML = `<div class="section">${esc(c.label)} // INDEX</div>${filters}<div class="grid">${recs.map(card).join("")}</div>`;
  window.scrollTo(0, 0);
}

function imageBlock(x) {
  if (CATS[x.cat].images === false || x.image === false) return "";
  const sources = x.image ? [x.image] : IMAGE_EXTENSIONS.map(ext => `images/${x.cat}/${x.id}.${ext}`);
  const first = sources.shift();
  return `<div class="image-frame">
    <img src="${esc(first)}" alt="${esc(x.name)}" data-fallbacks="${esc(sources.join(","))}" onerror="nextImage(this)">
    <div class="image-placeholder"><span>NO VISUAL RECORD</span></div>
    <div class="image-scan"></div>
  </div>`;
}

/* Try the next file extension; show the placeholder when none exist. */
function nextImage(img) {
  const rest = img.dataset.fallbacks ? img.dataset.fallbacks.split(",") : [];
  if (rest.length) {
    img.dataset.fallbacks = rest.slice(1).join(",");
    img.src = rest[0];
  } else {
    img.parentElement.classList.add("missing");
  }
}
window.nextImage = nextImage;

function detailBlock(label, value) {
  const body = Array.isArray(value)
    ? `<ul>${value.map(v => `<li>${fmt(v)}</li>`).join("")}</ul>`
    : `<p>${fmt(value)}</p>`;
  return `<div class="detail"><b>${esc(label)}</b>${body}</div>`;
}

function roomsBlock(rooms) {
  if (!rooms || !rooms.length) return "";
  return `<div class="section">AREA LOG</div><div class="rooms">${rooms.map(r => {
    const status = r.status || "EXPLORED";
    const cls = status === "EXPLORED" ? "updated" : status === "UNEXPLORED" ? "unverified" : "partial";
    return `<div class="room ${status === "UNEXPLORED" ? "unexplored" : ""}">
      <div class="room-code">${esc(r.code || "")}</div>
      <div><div class="room-name">${esc(r.name)}</div>${r.text ? `<p>${fmt(r.text)}</p>` : ""}</div>
      ${badge(status, cls)}
    </div>`;
  }).join("")}</div>`;
}

/* Audio: "audio" is a path, one {src, title, note} object, or a list of either. */
function tracksOf(x) {
  const a = x.audio;
  if (!a) return [];
  return (Array.isArray(a) ? a : [a]).map(t => typeof t === "string" ? { src: t } : t).filter(t => t && t.src);
}

function audioBlock(x) {
  const tracks = tracksOf(x);
  if (!tracks.length) return "";
  return `<div class="section">AUDIO LOG</div><div class="tracks">${tracks.map((t, i) => {
    const title = t.title || (tracks.length > 1 ? `${x.name} // Track ${i + 1}` : x.name);
    return `<div class="track">
      <button class="track-play" type="button" aria-label="Play ${esc(title)}">${ICON_PLAY}</button>
      <div class="track-main">
        <div class="track-head"><span class="track-title">${esc(title)}</span><span class="track-time">--:-- / --:--</span></div>
        ${t.note ? `<div class="track-note">${fmt(t.note)}</div>` : ""}
        <input class="track-seek" type="range" min="0" max="1000" value="0" step="1" aria-label="Seek ${esc(title)}" disabled>
        <div class="track-error">SIGNAL LOST // AUDIO FILE NOT FOUND</div>
      </div>
      <audio preload="metadata" src="${esc(t.src)}"></audio>
    </div>`;
  }).join("")}</div>`;
}

function clock(sec) {
  if (!isFinite(sec)) return "--:--";
  sec = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
}

/* Hook up the players in a rendered record. Only one track plays at a time. */
function wireAudio(root) {
  root.querySelectorAll(".track").forEach(el => {
    const audio = el.querySelector("audio");
    const btn = el.querySelector(".track-play");
    const seek = el.querySelector(".track-seek");
    const time = el.querySelector(".track-time");
    const title = el.querySelector(".track-title").textContent;
    let seeking = false;
    const show = () => {
      time.textContent = `${clock(audio.currentTime)} / ${clock(audio.duration)}`;
      if (!seeking && audio.duration) seek.value = Math.round(audio.currentTime / audio.duration * 1000);
    };
    const playing = on => {
      el.classList.toggle("playing", on);
      btn.innerHTML = on ? ICON_PAUSE : ICON_PLAY;
      btn.setAttribute("aria-label", `${on ? "Pause" : "Play"} ${title}`);
    };
    btn.addEventListener("click", () => {
      if (audio.paused) {
        document.querySelectorAll(".track audio").forEach(o => { if (o !== audio) o.pause(); });
        audio.play().catch(() => {});
      } else audio.pause();
    });
    audio.addEventListener("loadedmetadata", () => { seek.disabled = false; show(); });
    audio.addEventListener("timeupdate", show);
    audio.addEventListener("play", () => playing(true));
    audio.addEventListener("pause", () => playing(false));
    audio.addEventListener("ended", () => { playing(false); audio.currentTime = 0; show(); });
    audio.addEventListener("error", () => { el.classList.add("missing"); btn.disabled = true; seek.disabled = true; });
    seek.addEventListener("input", () => {
      seeking = true;
      if (audio.duration) time.textContent = `${clock(seek.value / 1000 * audio.duration)} / ${clock(audio.duration)}`;
    });
    seek.addEventListener("change", () => {
      seeking = false;
      if (audio.duration) audio.currentTime = seek.value / 1000 * audio.duration;
    });
  });
}

function logBlock(log) {
  if (!log || !log.length) return "";
  return `<div class="section">FIELD LOG</div><div class="log">${log.map(l =>
    `<div class="log-row"><span>${l.session != null ? "S" + esc(l.session) : "--"}</span><p>${fmt(l.text)}</p></div>`).join("")}</div>`;
}

/* Reference articles: body is a list of blocks
   {"h": "Heading"} | {"p": "text"} | {"list": ["a","b"]} | {"table": {"head": [...], "rows": [[...]]}} | {"house": "text", "title": "..."} */
function refBody(blocks) {
  return `<div class="ref">${(blocks || []).map(b => {
    if (b.h) return `<h4>${esc(b.h)}</h4>`;
    if (b.p) return `<p>${fmt(b.p)}</p>`;
    if (b.list) return `<ul>${b.list.map(i => `<li>${fmt(i)}</li>`).join("")}</ul>`;
    if (b.table) return `<div class="table-wrap"><table class="ref-table">
      <thead><tr>${b.table.head.map(h => `<th>${esc(h)}</th>`).join("")}</tr></thead>
      <tbody>${b.table.rows.map(r => `<tr>${r.map(cell => `<td>${fmt(cell)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
    if (b.house) return `<div class="house"><b>${esc(b.title || "HOUSE RULE")}</b><p>${fmt(b.house)}</p></div>`;
    return "";
  }).join("")}</div>`;
}

function entry(cat, id) {
  const c = CATS[cat];
  const raw = DATA[cat].find(y => y.id === id);
  if (!raw) return category(cat);
  const x = { ...raw, cat };
  const monarch = x.special === "monarch";
  setActiveNav(cat);
  setBreadcrumb([["DATAPAD", "#/"], [c.label, href(cat)], [x.name]]);
  setTitle(c.label, c.layout === "reference" ? "REFERENCE FILE // PLAYER ACCESS" : "FIELD CREW NETWORK RECORD // AUTHORIZED ACCESS");
  count.textContent = "RECORD OPEN";

  const facts = Object.entries(x.facts || {}).map(([k, v]) =>
    `<div class="fact"><small>${esc(labelFor(k))}</small>${Array.isArray(v) ? `<ul>${v.map(i => `<li>${fmt(i)}</li>`).join("")}</ul>` : `<strong>${fmt(v)}</strong>`}</div>`).join("");
  const reds = (x.redactions || []).map(t => `<div class="redaction-line"><span class="redaction">${fmt(t)}</span></div>`).join("");
  const details = DETAIL_FIELDS.filter(([k]) => x[k]).map(([k, label]) => detailBlock(label, x[k])).join("")
    + (x.sections || []).map(s => detailBlock(s.title.toUpperCase(), s.items || s.text)).join("");
  const links = (x.links || []).map(find).filter(Boolean)
    .map(z => `<a class="link" href="${href(z.cat, z.id)}">${esc(z.name)}</a>`).join("");
  const image = imageBlock(x);

  let main;
  if (c.layout === "reference") {
    main = `${paragraphs(x.desc)}${audioBlock(x)}${refBody(x.body)}`;
  } else {
    main = `
      ${facts ? `<div class="facts">${facts}</div>` : ""}
      ${c.layout === "rumor" ? `<p class="rumor-quote">“${fmt(x.quote)}”</p>` : ""}
      <div class="section">FIELD NOTES</div>
      ${paragraphs(x.desc)}${reds}${details}
      ${audioBlock(x)}
      ${x.body ? refBody(x.body) : ""}
      ${roomsBlock(x.rooms)}
      ${logBlock(x.log)}`;
  }

  content.innerHTML = `<article class="entry ${monarch ? "monarch-record" : ""}">
    <div class="record-topline"><span>${monarch ? "SYSTEM AUTHORITY RECORD" : c.layout === "reference" ? "REFERENCE FILE" : "FIELD ARCHIVE RECORD"}</span><span>${esc(x.recordId || "UNASSIGNED")}</span></div>
    <div class="entryhead">
      <div>
        <div class="meta">${[x.status, regionLabel(x.region), x.flagSession != null ? "SESSION " + x.flagSession : ""].filter(Boolean).map(esc).join(" // ")}</div>
        <h2>${esc(x.name)}</h2>
        <div class="entry-subtitle">${fmt(x.subtitle || "")}</div>
      </div>
      <div class="entry-badges">${badges(x)}</div>
    </div>
    <div class="record-layout ${image ? "" : "no-image"}">
      <div>
        ${main}
        ${links ? `<div class="section">KNOWN ASSOCIATIONS</div><div class="links">${links}</div>` : ""}
      </div>
      ${image}
    </div>
  </article>`;
  wireAudio(content);
  window.scrollTo(0, 0);
}

function doSearch(q) {
  q = q.toLowerCase().trim();
  if (!q) { route(); return; }
  const r = all().filter(x => JSON.stringify(x).toLowerCase().includes(q));
  setActiveNav("");
  setBreadcrumb([["DATAPAD", "#/"], ["SEARCH"]]);
  setTitle("SEARCH RESULTS", `${r.length} matching record(s).`);
  count.textContent = `${r.length} HITS`;
  content.innerHTML = `<div class="section">QUERY // ${esc(q.toUpperCase())}</div>` +
    (r.length ? `<div class="grid">${r.map(card).join("")}</div>` : `<div class="muted">NO MATCHING RECORDS</div>`);
}

search.addEventListener("input", e => doSearch(e.target.value));

load();
