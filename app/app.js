{
const $ = q => document.querySelector(q);
const esc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const ICON = {
  home: '<path d="M4 5h16v14H4zM8 9h8M8 13h5"/>', terms: '<path d="M6 3h12v18l-6-4-6 4z"/>', book: '<path d="M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z"/>',
  facts: '<path d="M9 18h6M10 21h4M8 14a6 6 0 1 1 8 0c-.7.6-1 1.2-1 2H9c0-.8-.3-1.4-1-2z"/>', search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  pod: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8"/>', play: '<path d="M8 5l11 7-11 7z" fill="currentColor"/>', pause: '<path d="M8 5v14M16 5v14" stroke-width="4"/>', out: '<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
  back: '<path d="M15 5l-7 7 7 7"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', check: '<path d="M5 13l4 4L19 7"/>'
};
const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
const flag = n => `<svg viewBox="0 0 60 60" aria-hidden="true">${FLAG[n]}</svg>`;

// Хадгалсан, уншсан тэмдэглэгээ зөвхөн энэ утсанд үлдэнэ
const load = (k, d) => { try { return JSON.parse(localStorage.getItem("dohio-" + k)) ?? d; } catch { return d; } };
const keep = (k, v) => { try { localStorage.setItem("dohio-" + k, JSON.stringify(v)); } catch {} };
let saved = load("saved", []), read = load("read", []), zoom = load("zoom", 1), q = "";

const SITE = "https://sandagbazartsedo-del.github.io/Kholboo-Lects/";
const art = n => ARTICLES.find(a => a.lec === n);
const mins = a => Math.ceil([a.hook, ...a.body, a.take].join(" ").length / 950);
const factKey = f => "f:" + f.lec + ":" + f.fig, termKey = t => "t:" + t.t;
const day = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
const COLORS = ["blue", "yellow", "red", "sky", "ink"];

const saveBtn = key => `<button class="btn" data-save="${esc(key)}" aria-pressed="${saved.includes(key)}" aria-label="Хадгалах">${ic("terms")}</button>`;
const cover = (a, tag = "span") => `<${tag} class="cover ${a.bg}"><svg viewBox="0 0 400 250" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">${ART[a.lec]}</svg><b>${esc(a.title)}</b></${tag}>`;
const meta = a => `<span>${ic("clock")}~${mins(a)} мин уншина</span><span>${a.lec}-р лекц</span>${read.includes(a.lec) ? `<span class="done">${ic("check")}Уншсан</span>` : ""}`;
const card = a => `<a class="card" href="#a-${a.lec}">${cover(a)}<span class="txt"><h3>${esc(a.hook)}</h3><span class="meta">${meta(a)}</span></span></a>`;
const fact = f => `<section class="fact ${COLORS[FACTS.indexOf(f) % 5]}"><strong>${esc(f.fig)}</strong><p>${esc(f.t)}</p><div><a href="#a-${f.lec}">${esc(art(f.lec).title)}</a>${saveBtn(factKey(f))}</div></section>`;
const term = t => `<div class="term"><h3>${esc(t.t)}</h3><p>${esc(t.m)}</p>${saveBtn(termKey(t))}</div>`;
const has = (s, w) => s.toLowerCase().includes(w);
const empty = (flagName, text, link = "") => `<div class="empty">${flag(flagName)}<p>${text}</p>${link}</div>`;

// Подкаст: тоглуулагч хуудас солиход ч үргэлжилнэ, хаана зогссоноо санана
const au = new Audio(); au.preload = "metadata";
let ep = null; const heard = load("heard", {});
const clock = s => isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "–:––";
const podKey = p => "p:" + p.title;
const pod = p => `<section class="pod"><div class="sleeve ${p.lec ? art(p.lec).bg : "blue"}">${p.lec ? `<svg viewBox="180 0 220 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${ART[p.lec]}</svg>` : flag("podcast")}</div>
  <div><h3>${esc(p.title)}</h3>${p.about ? `<p>${esc(p.about)}</p>` : ""}<div class="meta">${p.date ? `<span>${esc(p.date)}</span>` : ""}${p.lec ? `<a href="#a-${p.lec}">${p.lec}-р лекцийн нийтлэл</a>` : ""}</div></div>
  <div class="acts">${p.audio ? `<button class="go" data-play="${PODCASTS.indexOf(p)}"></button>` : `<a class="go" href="${esc(p.url)}" target="_blank" rel="noopener">${ic("out")}Нээж сонсох</a>`}${saveBtn(podKey(p))}</div></section>`;
function paint() {
  document.querySelectorAll("[data-play]").forEach(b => { const on = PODCASTS[b.dataset.play] === ep && !au.paused; b.innerHTML = ic(on ? "pause" : "play") + (on ? "Зогсоох" : "Сонсох"); });
  const box = $("#player"); box.hidden = !ep; document.body.classList.toggle("playing", !!ep);
  if (!ep) return;
  $("#p-name").textContent = ep.title; $("#p-go").innerHTML = ic(au.paused ? "play" : "pause"); $("#p-go").setAttribute("aria-label", au.paused ? "Сонсох" : "Зогсоох");
  $("#p-rate").textContent = au.playbackRate + "×"; tick();
}
function tick() { const d = au.duration; $("#p-seek").max = isFinite(d) ? d : 0; $("#p-seek").value = au.currentTime; $("#p-time").textContent = clock(au.currentTime) + " / " + clock(d); }
const fail = () => { if (ep) $("#p-time").textContent = "Бичлэгийг нээж чадсангүй. Интернэтээ шалгаарай."; };
function toggle(p) {
  if (p !== ep) { ep = p; const at = heard[p.title] || 0, rate = au.playbackRate; au.defaultPlaybackRate = rate; au.src = new URL(p.audio, PODCAST_BASE); au.addEventListener("loadedmetadata", () => { if (at < au.duration - 5) au.currentTime = at; }, { once: true }); }
  else if (!au.paused) { au.pause(); return; }
  au.play().catch(e => { if (e.name !== "AbortError") fail(); }); paint();
}
const mark = () => { if (ep) { heard[ep.title] = au.ended ? 0 : Math.floor(au.currentTime); keep("heard", heard); } };
for (const n of ["play", "pause", "ended", "loadedmetadata"]) au.addEventListener(n, paint);
for (const n of ["pause", "ended"]) au.addEventListener(n, mark);
au.addEventListener("timeupdate", tick); au.addEventListener("error", fail); addEventListener("pagehide", mark);

const VIEWS = {
  home() {
    const left = ARTICLES.filter(a => !read.includes(a.lec)), pool = left.length ? left : ARTICLES, top = pool[day() % pool.length];
    const rows = [...CATS.map(c => [c.id, c.id, c.name, ARTICLES.filter(a => a.cat === c.id).length + " нийтлэл"]), ["terms", "terms", "Нэр томьёо", TERMS.length + " тайлбар"], ["facts", "facts", "Баримт", FACTS.length + " баримт"]];
    return `<div class="cats">${rows.map(([h, f, n, c]) => `<a href="#${h}">${flag(f)}${n}<small>${c}</small></a>`).join("")}</div>
      <div class="top">${card(top)}<h2 class="sec">Өнөөдрийн баримт</h2>${fact(FACTS[day() * 11 % FACTS.length])}</div>
      <h2 class="sec">Бүх нийтлэл${read.length ? `, ${read.length}/${ARTICLES.length} уншсан` : ""}</h2>
      <div class="list">${ARTICLES.filter(a => a !== top).map(card).join("")}</div>`;
  },
  terms: () => `<h1 class="h1">Нэр томьёо</h1><input class="find" id="term-find" type="search" placeholder="Нэр томьёо хайх" aria-label="Нэр томьёо хайх" autocomplete="off"><div class="terms" id="out"></div>`,
  facts: () => `<h1 class="h1">Баримт</h1><p class="intro">Лекцүүдээс түүсэн сонирхолтой тоо, он, баримтууд. Доорх гарчиг дээр дарж дэлгэрэнгүйг уншаарай.</p><div class="list">${FACTS.map(fact).join("")}</div>`,
  podcast: () => `<h1 class="h1">Подкаст</h1><p class="intro">Холбоо, дохиоллын сэдвүүдийг замдаа, ажлынхаа хажуугаар сонсоорой.</p>` + (PODCASTS.map(pod).join("") || empty("podcast", "Анхны дугаар удахгүй нэмэгдэнэ.", '<a href="#home">Нийтлэл унших</a>')),
  saved() {
    const a = ARTICLES.filter(x => saved.includes("a:" + x.lec)), f = FACTS.filter(x => saved.includes(factKey(x))), t = TERMS.filter(x => saved.includes(termKey(x))), p = PODCASTS.filter(x => saved.includes(podKey(x)));
    const part = (n, h) => h ? `<h2 class="sec">${n}</h2>${h}` : "";
    return `<h1 class="h1">Хадгалсан</h1>` + (part("Нийтлэл", a.length && `<div class="list">${a.map(card).join("")}</div>`) + part("Подкаст", p.map(pod).join("")) + part("Баримт", f.length && `<div class="list">${f.map(fact).join("")}</div>`) + part("Нэр томьёо", t.map(term).join(""))
      || empty("sansar", "Одоогоор хадгалсан зүйл алга. Нийтлэл, баримт, нэр томьёоны хажуугийн тэмдэг дээр дарж энд цуглуулаарай.", '<a href="#home">Нийтлэл үзэх</a>'));
  },
  search: () => `<h1 class="h1">Хайх</h1><input class="find" id="all-find" type="search" placeholder="Жишээ нь: антенн, дрон, 5G" aria-label="Бүх агуулгаас хайх" autocomplete="off"><div id="out"></div>`,
  cat(c) {
    const l = ARTICLES.filter(a => a.cat === c.id);
    return `<h1 class="h1">${c.full}</h1><p class="intro">${l.length} нийтлэл, ${FACTS.filter(f => art(f.lec).cat === c.id).length} баримт</p><div class="list">${l.map(card).join("")}</div><h2 class="sec">Энэ сэдвийн баримт</h2><div class="list">${FACTS.filter(f => art(f.lec).cat === c.id).map(fact).join("")}</div>`;
  },
  article(a) {
    const i = ARTICLES.indexOf(a), next = ARTICLES[(i + 1) % ARTICLES.length], t = TERMS.filter(x => x.lec === a.lec);
    return `<article>${cover(a, "div")}<h1>${esc(a.hook)}</h1><div class="meta">${meta(a)}</div>
      <div class="body">${a.body.map(p => p.startsWith("## ") ? `<h2>${esc(p.slice(3))}</h2>` : `<p>${esc(p)}</p>`).join("")}</div>
      <div class="take" id="end"><small>Санах гол санаа</small>${esc(a.take)}</div>
      ${t.length ? `<h2 class="sec">Холбогдох нэр томьёо</h2>${t.map(term).join("")}` : ""}
      ${a.src ? `<h2 class="sec">Эх сурвалж</h2><ul class="src">${a.src.map(([n, u]) => `<li><a href="${esc(u)}">${esc(n)}</a></li>`).join("")}</ul>` : ""}
      <p class="src">Энэ нийтлэл «Холбоо, дохиолол, техникийн хэрэглээ» хичээлийн ${a.lec}-р лекцэд үндэслэв. <a href="${SITE}">Хичээлийн сайт</a></p>
      <h2 class="sec">Дараагийн нийтлэл</h2>${card(next)}</article>`;
  }
};

function results() {
  const out = $("#out"), w = q.trim().toLowerCase();
  if (!out) return;
  queueMicrotask(paint);
  if (route() === "terms") {
    let h = "", last = "";
    for (const t of TERMS.filter(t => !w || has(t.t + " " + t.m, w))) { const L = /^\d/.test(t.t) ? "0–9" : t.t[0].toUpperCase(); if (L !== last) h += `<h2>${esc(last = L)}</h2>`; h += term(t); }
    out.innerHTML = h || empty("terms", "Ийм нэр томьёо олдсонгүй. Өөр үгээр хайгаад үзээрэй.");
    return;
  }
  if (!w) { out.innerHTML = '<p class="intro">Нийтлэл, нэр томьёо, баримт бүгдээс зэрэг хайна.</p>'; return; }
  const a = ARTICLES.filter(x => has([x.title, x.hook, ...x.body, x.take].join(" "), w)), t = TERMS.filter(x => has(x.t + " " + x.m, w)), p = PODCASTS.filter(x => has(x.title + " " + (x.about || ""), w)), f = FACTS.filter(x => has(x.fig + " " + x.t, w));
  out.innerHTML = (a.length ? `<h2 class="sec">Нийтлэл (${a.length})</h2><div class="list">${a.map(card).join("")}</div>` : "") + (p.length ? `<h2 class="sec">Подкаст (${p.length})</h2>${p.map(pod).join("")}` : "") + (t.length ? `<h2 class="sec">Нэр томьёо (${t.length})</h2>${t.map(term).join("")}` : "") +
    (f.length ? `<h2 class="sec">Баримт (${f.length})</h2><div class="list">${f.map(fact).join("")}</div>` : "") || empty("utas", "Юу ч олдсонгүй. Богино үгээр хайгаад үзээрэй.");
}

const route = () => location.hash.slice(1) || "home";
const pos = {}; let cur = null, depth = 0;
function show() {
  const r = route(), n = r.match(/^a-(\d+)$/), a = n && art(+n[1]), c = CATS.find(x => x.id === r);
  const main = ["terms", "facts", "podcast", "saved"].includes(r) ? r : a || c || r === "search" ? "" : "home";
  if (r !== cur) q = "";
  cur = r;
  $("main").innerHTML = a ? VIEWS.article(a) : c ? VIEWS.cat(c) : (Object.hasOwn(VIEWS, r) && !["cat", "article"].includes(r) ? VIEWS[r] : VIEWS.home)();
  $("#bar").innerHTML = (main ? `<a class="logo" href="#home">${flag("logo")}Дохио</a>` : `<button class="btn" data-back aria-label="Буцах">${ic("back")}</button><span style="margin-right:auto"></span>`) +
    (a ? `<button class="btn txt" data-zoom aria-label="Үсгийн хэмжээ солих">Аа</button>${saveBtn("a:" + a.lec)}` : r === "search" ? "" : `<a class="btn" href="#search" aria-label="Хайх">${ic("search")}</a>`);
  document.querySelectorAll("nav a").forEach(x => x.hash === "#" + main ? x.setAttribute("aria-current", "page") : x.removeAttribute("aria-current"));
  document.title = a ? a.title : "Дохио";
  const inp = $(".find");
  if (inp) { inp.value = q; results(); if (r === "search") inp.focus(); }
  paint();
  scrollTo(0, pos[r] || 0);
}

document.documentElement.style.setProperty("--z", zoom);
addEventListener("scroll", () => {
  if (cur !== route()) return;
  const end = $("#end"), n = +cur.slice(2);
  if (!end) pos[cur] = scrollY;
  else if (!read.includes(n) && end.getBoundingClientRect().top < innerHeight) keep("read", read = [...read, n]); // төгсгөлд нь хүрвэл «Уншсан»
}, { passive: true });
addEventListener("hashchange", () => { depth++; show(); });
addEventListener("input", e => { if (e.target.id === "p-seek") au.currentTime = e.target.value; if (e.target.matches(".find")) { q = e.target.value; results(); } });
addEventListener("click", e => {
  const s = e.target.closest("[data-save]");
  if (s) {
    const k = s.dataset.save, on = !saved.includes(k);
    saved = on ? [...saved, k] : saved.filter(x => x !== k); keep("saved", saved);
    document.querySelectorAll("[data-save]").forEach(b => { if (b.dataset.save === k) b.setAttribute("aria-pressed", on); });
  } else if (e.target.closest("[data-play]")) toggle(PODCASTS[e.target.closest("[data-play]").dataset.play]);
  else if (e.target.closest("[data-pl]")) {
    const a = e.target.closest("[data-pl]").dataset.pl;
    if (a === "go") toggle(ep);
    else if (a === "rate") { const R = [1, 1.25, 1.5, 0.75]; au.playbackRate = R[(R.indexOf(au.playbackRate) + 1) % 4]; paint(); }
    else if (a === "close") { au.pause(); mark(); ep = null; paint(); }
    else au.currentTime = Math.max(0, Math.min(au.duration || 0, au.currentTime + +a));
  } else if (e.target.closest("[data-back]")) depth ? history.back() : location.hash = "home";
  else if (e.target.closest("[data-zoom]")) { zoom = zoom >= 1.3 ? 1 : +(zoom + .15).toFixed(2); keep("zoom", zoom); document.documentElement.style.setProperty("--z", zoom); }
  else { const n = e.target.closest("nav a"); if (n) pos[n.hash.slice(1)] = 0, n.hash.slice(1) === route() && scrollTo(0, 0); }
});
$("nav div").innerHTML = [["home", "home", "Нийтлэл"], ["terms", "book", "Нэр томьёо"], ["facts", "facts", "Баримт"], ["podcast", "pod", "Подкаст"], ["saved", "terms", "Хадгалсан"]].map(([h, i, n]) => `<a href="#${h}">${ic(i)}${n}</a>`).join("");
show();

// Интернэтгүй үед ажиллуулах хэсэг (зөвхөн нийтэлсэн сайт дээр ажиллана)
if ("serviceWorker" in navigator && /(github\.io|localhost)$/.test(location.hostname)) navigator.serviceWorker.register("sw.js").catch(() => {});
}
