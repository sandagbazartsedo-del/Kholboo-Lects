// Энэ файлыг өөрчлөх шаардлагагүй. Лекц нэмэхдээ зөвхөн lectures.js-ийг засна.
(function () {
  const app = document.getElementById("app");
  const KEY = "reviewed-lectures";
  const HW_KEY = "done-homework";

  function load(key) {
    try { return JSON.parse(localStorage.getItem(key)) || []; } catch (e) { return []; }
  }
  function save(key, list) {
    try { localStorage.setItem(key, JSON.stringify(list)); } catch (e) {}
  }
  const getDone = () => load(KEY);
  const setDone = list => save(KEY, list);
  const getHw = () => load(HW_KEY);
  function toggleHw(n) {
    const list = getHw();
    save(HW_KEY, list.includes(n) ? list.filter(x => x !== n) : list.concat(n));
  }
  const hasHw = l => String(l.homework ?? "").trim() !== "";
  function esc(s) {
    return String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  }
  const pad = n => String(n).padStart(2, "0");
  // Тооны ард залгах нөхцөл: 01-ийг, 02-ыг, 06-г ... ; 16-аас, 17-оос ...
  const acc = n => n % 10 ? ["", "ийг", "ыг", "ыг", "ийг", "ыг", "г", "г", "ыг", "ийг"][n % 10] : n === 10 ? "ыг" : "ийг";
  const abl = n => n % 10 ? ["", "ээс", "оос", "аас", "өөс", "аас", "аас", "оос", "аас", "өөс"][n % 10] : n === 20 ? "оос" : "аас";
  const gen = n => n % 10 ? ["", "ийн", "ын", "ын", "ийн", "ын", "гийн", "гийн", "ын", "ийн"][n % 10] : n === 10 ? "ын" : "ийн";
  const LOCK = `<svg class="ico" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/></svg>`;

  // ---- Лекцийн түгжээ ----
  // Лекц 1 үргэлж нээлттэй. Дараагийн лекц нь өмнөх лекцээ бүрэн уншиж
  // («Давтаж дууслаа» дарсан), гэрийн даалгавартай бол түүнийгээ илгээсэн
  // үед нээгдэнэ. lectures.js дотор COURSE.lockLectures: false гэвэл түгжээ унтарна.
  const lockOn = () => COURSE.lockLectures !== false;
  const WPM = 150; // минутад уншдаг үгийн дундаж тоо
  const isRead = n => getDone().includes(n);
  const hwOk = l => !hasHw(l) || getHw().includes(l.number);
  function isOpen(i) {
    if (!lockOn() || i <= 0) return true;
    const p = LECTURES[i - 1];
    return isOpen(i - 1) && isRead(p.number) && hwOk(p);
  }
  // Лекцийн текстийн урттай уялдуулсан хамгийн бага унших хугацаа (секунд)
  function minReadSecs(l) {
    if (l.minReadMinutes) return Math.round(l.minReadMinutes * 60);
    const text = [l.summary, ...(l.keyPoints || []), ...(l.terms || []).map(t => t.term + " " + t.meaning),
      ...(l.questions || []).map(q => q.q), l.homework || ""].join(" ");
    const words = text.split(/\s+/).filter(Boolean).length;
    return Math.min(600, Math.max(60, Math.round(words / WPM * 60)));
  }
  // Нүүрэнд харуулах ойролцоо хугацаа (минут): асуултын хариултыг оруулж тооцно
  function readMins(l) {
    const words = (l.questions || []).map(q => q.a).join(" ").split(/\s+/).filter(Boolean).length;
    return Math.ceil((minReadSecs(l) + words / WPM * 60) / 60);
  }
  // Одоо уншиж буй лекцийн явц (хуудсаа шинэчлэхэд эхнээс нь тоолно)
  let reading = null, timer = null, observer = null;
  function stopReading() {
    clearInterval(timer); timer = null;
    observer?.disconnect(); observer = null;
  }
  const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  // Дараагийн хийх зүйл: уншаагүй эсвэл даалгавар нь үлдсэн анхны лекц
  function nextCard(l) {
    if (!l) return `<div class="next-card all-done"><div>
        <h2>Та бүх лекцийг үзэж дууслаа</h2>
        <p>Доорх жагсаалтаас аль ч лекцээ дахин давтаарай.</p></div></div>`;
    const hwLeft = isRead(l.number);
    return `<a class="next-card" href="#${hwLeft ? "homework" : "lecture"}-${l.number}">
        <span class="next-text">
          <span class="next-meta">Лекц ${pad(l.number)} · ${hwLeft ? "Гэрийн даалгавар үлдсэн" : `ойролцоогоор ${readMins(l)} мин`}</span>
          <span class="next-title">${esc(l.title)}</span>
        </span>
        <span class="btn primary next-go">${hwLeft ? "Даалгавраа хийх" : "Эхлэх"} →</span>
      </a>`;
  }

  function lectureRow(l, i) {
    const read = isRead(l.number), open = isOpen(i), prev = LECTURES[i - 1];
    const hwDone = getHw().includes(l.number), qs = l.questions?.length;
    const why = !open && (isRead(prev.number)
      ? `${pad(prev.number)}-${gen(prev.number)} даалгаврыг хийвэл нээгдэнэ`
      : `${pad(prev.number)}-${acc(prev.number)} дуусгавал нээгдэнэ`);
    return `
          <li class="${read ? "done" : ""} ${open ? "" : "locked"}">
            <a class="item" href="#lecture-${l.number}">
              <span class="num">${pad(l.number)}</span>
              <span class="item-body">
                <span class="item-title">${esc(l.title)}</span>
                ${l.date ? `<span class="item-date">${esc(l.date)}</span>` : ""}
                <span class="tags">
                  ${hasHw(l) ? `<span class="tag ${hwDone ? "ok" : ""}">${hwDone ? "✓ " : ""}Гэрийн даалгавар</span>` : ""}
                  ${qs ? `<span class="tag">Сорил · ${qs} асуулт</span>` : ""}
                </span>
              </span>
              <span class="badge">${!open ? `${LOCK}<span>${why}</span>` : read ? "✓ Давтах" : "Эхлэх →"}</span>
            </a>
          </li>`;
  }

  // Лекцүүдийг COURSE.modules-ийн дагуу бүлэглэнэ. Модуль нь from дугаараас
  // эхэлж, дараагийн модуль хүртэл үргэлжилнэ.
  function moduleList(next) {
    const mods = COURSE.modules?.length ? COURSE.modules : [{ title: "Бүх лекц", from: 1 }];
    return mods.map((m, k) => {
      const end = mods[k + 1]?.from ?? Infinity;
      const ls = LECTURES.filter(l => (k === 0 || l.number >= m.from) && l.number < end);
      if (!ls.length) return "";
      const read = ls.filter(l => isRead(l.number)).length;
      const range = ls.length > 1 ? `${pad(ls[0].number)}–${pad(ls[ls.length - 1].number)}` : pad(ls[0].number);
      return `
        <details class="module" ${ls.includes(next) ? "open" : ""}>
          <summary>
            <span class="mod-text"><span class="mod-title">${esc(m.title)}</span>
              <span class="mod-meta">Лекц ${range}</span></span>
            <span class="mod-count">${read === ls.length ? "✓ " : ""}${read}/${ls.length} үзсэн</span>
          </summary>
          <ol class="list">${ls.map(l => lectureRow(l, LECTURES.indexOf(l))).join("")}</ol>
        </details>`;
    }).join("");
  }

  function renderHome() {
    const total = LECTURES.length;
    const read = LECTURES.filter(l => isRead(l.number)).length;
    const next = LECTURES.find(l => !isRead(l.number) || !hwOk(l));
    document.title = COURSE.title;
    app.innerHTML = `
      <header class="head home-head${COURSE.teacherPhoto ? " has-photo" : ""}">
        ${COURSE.teacherPhoto ? `<img class="teacher-photo" src="${esc(COURSE.teacherPhoto)}" alt="${esc(COURSE.teacher)}" width="160" height="160">` : ""}
        <span class="eyebrow">${esc(COURSE.school)}</span>
        <h1>${esc(COURSE.title)}</h1>
        <span class="meta">${esc(COURSE.teacher)}</span>
        <div class="hero-actions">
          <a class="hero-btn main" href="#lectures">Лекцүүдийг үзэх</a>
          <a class="hero-btn" href="#homework">Гэрийн даалгавар</a>
        </div>
        <div class="hero-links">
          <a href="#goals">Хичээлийн зорилго</a>
          <a href="#assignments">Бие даалт</a>
          <a href="#grading">Дүгнэх арга</a>
          <a href="#podcast">Подкаст</a>
        </div>
      </header>
      <section class="section start" aria-label="Таны ахиц">
        <div class="course-progress">
          <span class="cp-text">${read ? `${total}-${abl(total)} ${read} лекц үзсэн` : "Эхний лекцээ эхлүүлээрэй"}</span>
          ${read ? "" : `<span class="cp-total">Нийт ${total} лекц</span>`}
          <span class="cp-track" aria-hidden="true"><span style="width:${read / total * 100}%"></span></span>
        </div>
        ${nextCard(next)}
      </section>
      <div class="modules" id="lectures">${moduleList(next)}</div>
      <p class="foot">Лекц бүрийн дараа энд орж товч агуулга, гол санаа, асуултаар давтаарай.${lockOn() ? ` Лекцээ бүрэн уншиж, гэрийн даалгавраа ${COURSE.homeworkForm ? "илгээсний" : "хийж тэмдэглэсний"} дараа дараагийн лекц нээгдэнэ.` : ""}</p>`;
  }

  function renderLecture(n) {
    const i = LECTURES.findIndex(l => l.number === n);
    if (i < 0) return renderHome();
    const l = LECTURES[i], prev = LECTURES[i - 1], next = LECTURES[i + 1];
    const done = getDone().includes(n);
    document.title = `Лекц ${n} · ${COURSE.title}`;
    if (!isOpen(i)) return renderLocked(l, prev);
    if (reading?.n !== n) { stopReading(); reading = { n, secs: 0, bottom: false, need: minReadSecs(l) }; }
    const nextOpen = next && isOpen(i + 1);

    const links = [
      l.slides && `<a class="btn" href="${esc(l.slides)}" target="_blank" rel="noopener">Слайд үзэх</a>`,
      l.video && `<a class="btn" href="${esc(l.video)}" target="_blank" rel="noopener">Бичлэг үзэх</a>`
    ].filter(Boolean).join("");

    app.innerHTML = `
      <a class="back" href="#">← Бүх лекц</a>
      <header class="head">
        <span class="eyebrow">Лекц ${pad(l.number)}${l.date ? " · " + esc(l.date) : ""}</span>
        <h1>${esc(l.title)}</h1>
      </header>

      <section class="section"><h3>Товч агуулга</h3><p>${esc(l.summary)}</p>
        ${l.word ? `<p class="word-dl"><a class="btn primary" href="${esc(l.word)}" download>Лекцийг Word-оор татах</a></p>` : ""}
      </section>

      <section class="section"><h3>Гол санаанууд</h3>
        ${l.keyPoints?.length ? `<ul class="points">${l.keyPoints.map(p => `<li>${esc(p)}</li>`).join("")}</ul>` : `<p class="empty">Удахгүй нэмэгдэнэ.</p>`}
      </section>

      ${l.terms?.length ? `<section class="section"><h3>Нэр томьёо</h3>
        <dl class="terms">${l.terms.map(t => `<div><dt>${esc(t.term)}</dt><dd>${esc(t.meaning)}</dd></div>`).join("")}</dl>
      </section>` : ""}

      ${l.legal?.length ? `<section class="section"><h3>Хууль эрх зүйн үндэс</h3>
        <p class="law-note">Заалтуудыг хураангуйлав. Хуулийн нэр дээр дарж нээнэ үү. Албан ёсны бүрэн эх: <a href="https://legalinfo.mn" target="_blank" rel="noopener">legalinfo.mn</a></p>
        ${l.legal.map((g, k) => `<details class="law"${k ? "" : " open"}>
          <summary>${esc(g.law)}<span class="law-count">${(g.items || []).length + (g.also || []).length} заалт</span></summary>
          <dl>${(g.items || []).map(x => `<div><dt>${esc(x.n)}</dt><dd>${esc(x.t)}</dd></div>`).join("")}</dl>
          ${g.note ? `<p class="law-also">${esc(g.note)}</p>` : ""}
          ${g.also?.length ? `<p class="law-also">${g.items?.length ? "Мөн холбогдох" : "Холбогдох"} заалт: ${esc(g.also.join(", "))}</p>` : ""}
        </details>`).join("")}
      </section>` : ""}

      ${hasHw(l) ? `<section class="section hw-section"><h3>Гэрийн даалгавар</h3>${hwBody(l)}
        <a class="hw-all" href="#homework">Бүх гэрийн даалгавар →</a>
      </section>` : ""}

      <section class="section"><h3>Слайд ба бичлэг</h3>
        ${links ? `<div class="links">${links}</div>` : (l.videos?.length ? "" : `<p class="empty">Слайд, бичлэг удахгүй нэмэгдэнэ.</p>`)}
        ${l.videos?.length ? `
          ${l.videosNote ? `<p class="vid-note">${esc(l.videosNote)}</p>` : ""}
          <div class="vid-groups">${l.videos.map(g => `
            <div class="vid-group">
              <h4>${esc(g.topic)}</h4>
              ${g.note ? `<p class="vid-gnote">${esc(g.note)}</p>` : ""}
              <ul class="vid-list">${(g.items || []).map(v => `
                <li>
                  <a class="vid-link" href="${esc(v.url)}" target="_blank" rel="noopener">
                    <span class="vid-icon" aria-hidden="true">${v.kind ? "📄" : "▶"}</span>
                    <span>${esc(v.title)}${v.kind ? ` <span class="vid-kind">${esc(v.kind)}</span>` : ""}</span>
                  </a>
                  ${v.note ? `<p class="vid-desc">${esc(v.note)}</p>` : ""}
                </li>`).join("")}</ul>
            </div>`).join("")}</div>` : ""}
      </section>

      <section class="section"><h3>Өөрийгөө шалгах асуултууд</h3>
        <div class="qs">${(l.questions || []).map((q, k) => `
          <div class="q">
            <span class="q-text">${k + 1}. ${esc(q.q)}</span>
            <div class="q-answer" id="ans-${k}" hidden>${esc(q.a)}</div>
            <button class="btn" data-k="${k}" type="button">Хариултыг харах</button>
          </div>`).join("")}</div>
      </section>

      ${l.openQuestions?.length ? `<section class="section"><h3>Нээлттэй асуулт</h3>
        <p class="oq-note">Нэг зөв хариулт байхгүй. Байр сууриа лекцийн агуулгаар үндэслэж ярилцаарай.</p>
        <ol class="oq">${l.openQuestions.map(q => `<li>${esc(q)}</li>`).join("")}</ol>
      </section>` : ""}

      ${closingCard(l)}

      <div id="read-end" aria-hidden="true"></div>
      <section class="section mark-section">
        <button class="btn ${done ? "is-done" : "primary"}" id="mark" type="button">${done ? "✓ Бүрэн уншсан" : "Давтаж дууслаа"}</button>
        <p class="read-hint" id="read-hint">${done && lockOn() && next && !hwOk(l) ? `Дараагийн лекцийг нээхийн тулд дээрх гэрийн даалгавраа ${COURSE.homeworkForm ? "зургаар илгээнэ" : "хийж тэмдэглэнэ"} үү.` : ""}</p>
      </section>

      <nav class="pager">
        ${prev ? `<a class="btn" href="#lecture-${prev.number}">← Лекц ${prev.number}</a>` : "<span></span>"}
        ${next ? (nextOpen
          ? `<a class="btn" href="#lecture-${next.number}">Лекц ${next.number} →</a>`
          : `<span class="btn is-locked" title="${esc(lockReason(l))}">${LOCK} Лекц ${next.number}</span>`) : ""}
      </nav>
      ${lockOn() && !done ? `<div class="read-bar" id="read-bar" role="status"></div>` : ""}`;

    app.querySelectorAll(".q button").forEach(b => b.addEventListener("click", () => {
      const a = document.getElementById("ans-" + b.dataset.k);
      a.hidden = !a.hidden;
      b.textContent = a.hidden ? "Хариултыг харах" : "Хариултыг нуух";
    }));
    bindHw(() => renderLecture(n));
    document.getElementById("mark").addEventListener("click", () => {
      if (done) return; // уншсан тэмдэглэгээг буцааж болохгүй, эс тэгвээс дараагийн лекц дахин түгжигдэнэ
      if (lockOn() && !readyToMark()) return updateReading();
      setDone(getDone().concat(n));
      stopReading();
      renderLecture(n);
    });
    if (lockOn() && !done) startReading();
  }

  const readyToMark = () => reading && reading.bottom && reading.secs >= reading.need;
  function updateReading() {
    const bar = document.getElementById("read-bar"), hint = document.getElementById("read-hint");
    const btn = document.getElementById("mark");
    if (!bar || !reading) return;
    const left = Math.max(0, reading.need - reading.secs);
    const pct = Math.min(100, Math.round(reading.secs / reading.need * 100));
    let msg;
    if (readyToMark()) msg = "Та лекцийг бүрэн уншлаа. «Давтаж дууслаа» товчийг дарна уу.";
    else if (left > 0 && !reading.bottom) msg = `Лекцийг доош нь хүртэл анхааралтай уншаарай · ${fmt(left)} үлдсэн`;
    else if (left > 0) msg = `Яарахгүй, дахин нэг харна уу · ${fmt(left)} үлдсэн`;
    else msg = "Лекцийн төгсгөл хүртэл доош гүйлгэж уншаарай.";
    bar.innerHTML = `<span class="read-track"><span style="width:${reading.bottom ? pct : Math.min(pct, 95)}%"></span></span><span>${msg}</span>`;
    bar.classList.toggle("ready", readyToMark());
    btn.classList.toggle("waiting", !readyToMark());
    btn.setAttribute("aria-disabled", String(!readyToMark()));
    hint.textContent = readyToMark() ? "" : "Лекцийг бүрэн уншсаны дараа энэ товч идэвхжинэ.";
  }
  function startReading() {
    const end = document.getElementById("read-end");
    observer?.disconnect();
    observer = new IntersectionObserver(es => {
      if (es.some(e => e.isIntersecting)) { reading.bottom = true; updateReading(); }
    });
    observer.observe(end);
    if (!timer) timer = setInterval(() => {
      if (document.visibilityState === "visible" && document.hasFocus()) { reading.secs++; updateReading(); }
    }, 1000);
    updateReading();
  }

  function lockReason(l) {
    const parts = [];
    if (!isRead(l.number)) parts.push(`Лекц ${l.number}-${acc(l.number)} бүрэн уншиж «Давтаж дууслаа» дарах`);
    if (!hwOk(l)) parts.push(`Лекц ${l.number}-${gen(l.number)} гэрийн даалгаврыг ${COURSE.homeworkForm ? "зургаар илгээх" : "хийж тэмдэглэх"}`);
    return parts.join(", ");
  }
  function renderLocked(l, prev) {
    stopReading();
    let p = prev;
    while (LECTURES.indexOf(p) > 0 && !isOpen(LECTURES.indexOf(p))) p = LECTURES[LECTURES.indexOf(p) - 1];
    const steps = [];
    if (!isRead(p.number)) steps.push(`<li>Лекц ${p.number}-${acc(p.number)} бүрэн уншиж, «Давтаж дууслаа» товчийг дарах</li>`);
    if (!hwOk(p)) steps.push(`<li>Лекц ${p.number}-${gen(p.number)} гэрийн даалгаврыг ${COURSE.homeworkForm ? "хийж, зургаар илгээх" : "хийж дуусгаад тэмдэглэх"}</li>`);
    app.innerHTML = `
      <a class="back" href="#">← Бүх лекц</a>
      <header class="head">
        <span class="eyebrow">Лекц ${pad(l.number)}</span>
        <h1>${esc(l.title)}</h1>
      </header>
      <section class="section locked-note">
        <h3>${LOCK} Энэ лекц одоогоор түгжээтэй</h3>
        <p>Нээхийн тулд:</p>
        <ol>${steps.join("")}</ol>
        <a class="btn primary" href="#lecture-${p.number}">Лекц ${p.number} руу очих</a>
      </section>`;
  }

  // Лекцийн төгсгөлийн карт: ёс зүй ба урам өгөх үг (lectures.js-ийн ethics,
  // encouragement; хоосон бол COURSE.defaultEthics / defaultEncouragement)
  function closingCard(l) {
    const pick = (v, d) => String(v ?? "").trim() || String(d ?? "").trim();
    const ethics = pick(l.ethics, COURSE.defaultEthics);
    const cheer = pick(l.encouragement, COURSE.defaultEncouragement);
    if (!ethics && !cheer) return "";
    return `<section class="section closing" aria-label="Лекцийн төгсгөлийн үг">
        ${ethics ? `<div class="closing-part">
          <span class="closing-icon" aria-hidden="true">⚖</span>
          <div><h4>Мэргэжлийн ёс зүй</h4><p>${esc(ethics)}</p></div>
        </div>` : ""}
        ${cheer ? `<div class="closing-part cheer">
          <span class="closing-icon" aria-hidden="true">✦</span>
          <div><h4>Танд урам өгөх үг</h4><p>${esc(cheer)}</p></div>
        </div>` : ""}
      </section>`;
  }

  // Даалгаврын текст, хугацаа, "хийсэн" товч
  function hwBody(l) {
    const done = getHw().includes(l.number);
    const form = COURSE.homeworkForm;
    return `
      ${l.homeworkDue ? `<span class="hw-due">Хугацаа: ${esc(l.homeworkDue)}</span>` : ""}
      <p class="hw-text">${esc(l.homework)}</p>
      ${form ? `<p class="hw-how">Даалгавраа хийгээд зургийг нь доорх товчоор илгээнэ. Маягтын «Лекц» хэсэгт <b>Лекц ${l.number}</b> гэж бичээрэй.</p>` : ""}
      <div class="links">
        ${form ? `<a class="btn primary" href="${esc(form)}" target="_blank" rel="noopener">📷 Зургаа илгээх</a>` : ""}
        <button class="btn ${done ? "is-done" : ""}" data-hw="${l.number}" type="button">${done
          ? (form ? "✓ Илгээсэн" : "✓ Хийж дууссан")
          : (form ? "Илгээсэн гэж тэмдэглэх" : "Хийж дууссан гэж тэмдэглэх")}</button>
      </div>`;
  }
  function bindHw(rerender) {
    app.querySelectorAll("[data-hw]").forEach(b => b.addEventListener("click", () => {
      toggleHw(Number(b.dataset.hw));
      rerender();
    }));
  }

  function renderHomework() {
    const items = LECTURES.filter(hasHw);
    const done = getHw().filter(n => items.some(l => l.number === n)).length;
    document.title = `Гэрийн даалгавар · ${COURSE.title}`;
    app.innerHTML = `
      <a class="back" href="#">← Бүх лекц</a>
      <header class="head">
        <span class="eyebrow">${esc(COURSE.title)}</span>
        <h1>Гэрийн даалгавар</h1>
      </header>
      <p class="progress">Нийт ${items.length} даалгавар · ${done}-${done ? acc(done) : "ийг"} хийсэн</p>
      ${items.length ? `<div class="hw-list">${items.map(l => {
        const open = isOpen(LECTURES.indexOf(l));
        return `
        <article id="homework-${l.number}" class="section hw-card ${getHw().includes(l.number) ? "done" : ""} ${open ? "" : "locked"}">
          <a class="hw-lec" href="#lecture-${l.number}"><span class="num">${pad(l.number)}</span><span>Лекц ${l.number} · ${esc(l.title)}</span></a>
          ${open ? hwBody(l) : `<p class="empty">${LOCK} Лекц нээгдсэний дараа энэ даалгавар харагдана.</p>`}
        </article>`;
      }).join("")}</div>` : `<p class="empty foot">Гэрийн даалгавар удахгүй нэмэгдэнэ.</p>`}
      <p class="foot">Даалгавраа ${COURSE.homeworkForm ? "зургаар илгээгээд «Илгээсэн»" : "хийж дуусаад «Хийж дууссан»"} товчийг дарж тэмдэглээрэй. Тэмдэглэл зөвхөн таны төхөөрөмж дээр хадгалагдана.</p>`;
    bindHw(renderHomework);
  }

  // ---- Хичээлийн зорилго, дүгнэх арга (агуулга нь syllabus.js-д) ----
  function infoHead(title) {
    document.title = `${title} · ${COURSE.title}`;
    return `
      <a class="back" href="#">← Бүх лекц</a>
      <header class="head">
        <span class="eyebrow">${esc(COURSE.title)}</span>
        <h1>${esc(title)}</h1>
      </header>`;
  }
  const infoItems = items => `<ol class="info-items">${items.map((x, i) => `
      <li><span class="num" aria-hidden="true">${i + 1}</span>
        <div><h4>${esc(x.title)}</h4><p>${esc(x.text)}</p></div></li>`).join("")}</ol>`;

  function renderGoals() {
    const g = SYLLABUS.goals;
    app.innerHTML = `${infoHead("Хичээлийн зорилго")}
      <p class="info-intro">${esc(g.intro)}</p>
      <section class="section"><h3>Зорилго</h3>${infoItems(g.aims)}</section>
      <section class="section"><h3>Хичээлийн төгсгөлд та</h3>${infoItems(g.outcomes)}</section>
      <section class="section info-text"><h3>Хичээлийн тухай</h3>${g.description.map(p => `<p>${esc(p)}</p>`).join("")}</section>
      <nav class="pager"><span></span><a class="btn" href="#assignments">Бие даалт →</a></nav>`;
  }

  function renderAssignments() {
    const a = SYLLABUS.assignments;
    app.innerHTML = `${infoHead("Бие даалт")}
      <p class="info-intro">${esc(a.intro)}</p>
      <section class="section info-text"><h3>Хугацаа</h3>
        ${a.schedules.map(s => `<table class="sched"><caption>${esc(s.title)}</caption>
          <thead><tr><th scope="col">Үе шат</th><th scope="col">Бие даалт 1</th><th scope="col">Бие даалт 2</th></tr></thead>
          <tbody>${s.rows.map(([h, ...c]) => `<tr><th scope="row">${esc(h)}</th>${c.map(x => `<td>${esc(x)}</td>`).join("")}</tr>`).join("")}</tbody>
        </table>`).join("")}
      </section>
      ${a.topics.map(t => `<section class="section info-text"><h3>${esc(t.title)} · <span class="nowrap">${esc(t.range)}</span></h3>
        ${t.groups.map(g => `<div class="topic-group"><h4>${esc(g.name)}</h4><ol>${g.items.map(x => `<li>${esc(x)}</li>`).join("")}</ol></div>`).join("")}
      </section>`).join("")}
      <section class="section"><h3>Бүтэц</h3>${infoItems(a.structure)}</section>
      <section class="section"><h3>Бичих шаардлага</h3><ul class="points">${a.rules.map(x => `<li>${esc(x)}</li>`).join("")}</ul></section>
      <nav class="pager"><a class="btn" href="#goals">← Хичээлийн зорилго</a><a class="btn" href="#grading">Дүгнэх арга →</a></nav>`;
  }

  const rubric = r => `<details class="rubric"><summary>${esc(r.title)}</summary>
      ${r.items.map(c => `<div class="crit"><h4>${esc(c.name)}</h4>
        <dl>${c.levels.map(([p, t]) => `<div><dt>${esc(p)}</dt><dd>${esc(t)}</dd></div>`).join("")}</dl>
      </div>`).join("")}</details>`;

  function renderGrading() {
    const g = SYLLABUS.grading;
    const total = g.parts.reduce((s, p) => s + p.points, 0);
    app.innerHTML = `${infoHead("Дүгнэх арга")}
      <section class="section"><h3>Нийт ${total} оноо</h3>
        <ul class="parts">${g.parts.map(p => `
          <li><span class="part-name">${esc(p.name)}</span><span class="part-pts">${p.points}</span>
            <span class="part-bar" aria-hidden="true"><span style="width:${p.points / total * 100}%"></span></span>
            <span class="part-note">${esc(p.note)}</span></li>`).join("")}</ul>
      </section>
      <section class="section"><h3>Заавал мэдэх босго</h3>
        <ul class="rules">${g.rules.map(r => `<li><b>${esc(r.big)}</b><span>${esc(r.text)}</span></li>`).join("")}</ul>
      </section>
      ${g.sections.map(s => `<section class="section info-text"><h3>${esc(s.title)}</h3>
        ${s.text.map(p => `<p>${esc(p)}</p>`).join("")}
        ${s.table ? `<dl class="mini">${s.table.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join("")}</dl>` : ""}
        ${s.after ? `<p>${esc(s.after)}</p>` : ""}
        ${(s.rubrics || []).map(rubric).join("")}
      </section>`).join("")}
      <nav class="pager"><a class="btn" href="#assignments">← Бие даалт</a><span></span></nav>`;
  }

  // ---- Подкаст (жагсаалт нь podcasts.js-д, «Дохио» апптай нэг) ----
  function renderPodcast() {
    app.innerHTML = `${infoHead("Подкаст")}
      ${PODCASTS.length ? PODCASTS.map(p => {
        const lec = LECTURES.find(l => l.number === p.lec);
        return `
      <article class="section pod">
        <h3>${esc(p.title)}</h3>
        ${p.about ? `<p>${esc(p.about)}</p>` : ""}
        ${p.audio ? `<audio controls preload="metadata" src="${esc(new URL(p.audio, PODCAST_BASE).href)}" aria-label="${esc(p.title)}"></audio>
        <p class="pod-err" hidden>Бичлэгийг нээж чадсангүй. Интернэтээ шалгаад хуудсаа дахин ачаална уу.</p>` : `<a class="btn primary" href="${esc(p.url)}" target="_blank" rel="noopener">Нээж сонсох</a>`}
        ${lec || p.date ? `<p class="pod-meta">${lec ? `<a href="#lecture-${lec.number}">Лекц ${lec.number} · ${esc(lec.title)}</a>` : ""}${p.date ? `<span>${esc(p.date)}</span>` : ""}</p>` : ""}
      </article>`;
      }).join("") : `<section class="section"><p>Анхны дугаар удахгүй нэмэгдэнэ.</p></section>`}`;
    const all = [...app.querySelectorAll(".pod audio")];
    all.forEach(a => {
      a.addEventListener("play", () => all.forEach(x => { if (x !== a) x.pause(); }));
      a.addEventListener("error", () => { a.nextElementSibling.hidden = false; });
    });
  }

  function route() {
    if (!/^#lecture-\d+$/.test(location.hash)) { stopReading(); reading = null; }
    if (location.hash === "#lectures") {
      if (!document.getElementById("lectures")) renderHome();
      document.getElementById("lectures").scrollIntoView({ behavior: "smooth" });
      return;
    }
    if (/^#homework(-\d+)?$/.test(location.hash)) {
      renderHomework(); window.scrollTo(0, 0);
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
      return;
    }
    if (location.hash === "#goals") { renderGoals(); window.scrollTo(0, 0); return; }
    if (location.hash === "#assignments") { renderAssignments(); window.scrollTo(0, 0); return; }
    if (location.hash === "#podcast") { renderPodcast(); window.scrollTo(0, 0); return; }
    if (location.hash === "#grading") { renderGrading(); window.scrollTo(0, 0); return; }
    const m = location.hash.match(/^#lecture-(\d+)$/);
    m ? renderLecture(Number(m[1])) : renderHome();
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", route);
  route();
})();
