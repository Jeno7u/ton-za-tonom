"use strict";

const { roots, scales, chords, intervals, openStrings, pc, notation, ascendingScale,
  chordNotes, chordSpellings, sameClasses, play, silence } = Music;
const main = document.getElementById("main");
const key = "tone-by-tone.v1";
const liveSuccessMs = 2000;
const roman = ["I", "II", "III", "IV", "V", "VI", "VII"];
const intervalNote = n => n === 1 ? "1 полутон" : n < 5 ? n + " полутона" : n + " полутонов";
const icons = {
  mic: '<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2m-7 9v3m-3 0h6"/>',
  note: '<path d="M9 18V5l12-3v13M9 8l12-3"/><ellipse cx="6" cy="18" rx="3" ry="2"/><ellipse cx="18" cy="15" rx="3" ry="2"/>',
  intervals: '<path d="M4 6h16M4 18h16M8 10v4m8-4v4"/>',
  scales: '<path d="M3 19h5v-5h5V9h5V4h3"/>',
  chords: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M9 5v14m6-14v14M6 5v7m6-7v7m6-7v7"/>',
  degrees: '<path d="m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/>',
  progression: '<circle cx="4" cy="16" r="2"/><circle cx="12" cy="9" r="2"/><circle cx="20" cy="14" r="2"/><path d="m6 15 4-5m4 0 4 3"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>',
  play: '<path d="m8 5 12 7-12 7z"/>',
  sound: '<path d="M3 9v6h4l5 4V5L7 9H3zm13 0a5 5 0 0 1 0 6m2-9a9 9 0 0 1 0 12"/>',
  mute: '<path d="M3 9v6h4l5 4V5L7 9H3zm13 1 5 5m0-5-5 5"/>',
  flame: '<path d="M12 22c4 0 7-3 7-7 0-3-2-5-3-6 0 3-2 3-2 3 1-5-2-8-3-9 0 3-1 5-3 7-2 2-3 4-3 6 0 3 3 6 7 6z"/>',
  star: '<path d="m12 2 2.8 6.5 7.2.6-5.5 4.7 1.7 7.2L12 17.2 5.8 21l1.7-7.2L2 9.1l7.2-.6z"/>',
  check: '<path d="m5 12 5 5L20 7"/>',
  ear: '<path d="M5 10a7 7 0 1 1 12 5c-1 1-2 1-3 3-.5 2-2 3-4 3-2 0-3-1-3-3m2-8a3 3 0 0 1 6 0c0 2-2 3-3 4"/>',
  guitar: '<path d="m13 8 6-6 3 3-6 6m-3-3 3 3c-2 1-2 2-2 4 0 3-3 6-6 6s-5-2-5-5c0-3 3-6 6-6 2 0 3 0 4-2z"/><circle cx="9" cy="15" r="1.5"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
};
function icon(name, size = 20) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
}
const modules = [
  { id: "notes", title: "Ноты на грифе", icon: "note", color: "green", level: "Основы", detail: "Открытые струны, лады и полутоны.",
    intro: "Каждая открытая струна уже звучит как нота. Стандартный строй от толстой шестой струны к тонкой первой — E–A–D–G–B–E.",
    facts: ["Сдвиг на один лад повышает или понижает ноту на полутон. От E до F и от B до C — полутон. От A до B — целый тон.", "Открытая струна и 12-й лад дают ноты с одинаковым названием, но на расстоянии октавы."],
    sample: { label: "Лады 0–4 шестой струны", root: 40, notes: [40,41,42,43,44] } },
  { id: "intervals", title: "Интервалы", icon: "intervals", color: "peach", level: "Основы", detail: "Расстояние между нотами и его звучание.",
    intro: "Интервал описывает расстояние между двумя нотами. Ноты можно сыграть по очереди или одновременно.",
    facts: ["Большая терция занимает 4 полутона, малая — 3. Разница в один полутон меняет характер трезвучия.", "Чистая квинта занимает 7 полутонов, чистая октава — 12. C–G — квинта, C–C в соседних октавах — октава."],
    sample: { label: "Чистая квинта C–G", root: 60, notes: [60,67] } },
  { id: "scales", title: "Гаммы", icon: "scales", color: "lilac", level: "Тональность", detail: "Мажор, минор и рисунки ступеней.",
    intro: "Гамма — ноты лада, сыгранные по порядку. Начни с тоники, пройди ступени и сыграй ту же тонику октавой выше.",
    facts: ["Мажор начинается с двух тонов, затем идёт полутон. В натуральном миноре начальный рисунок — тон, полутон, тон.", "Гармонический минор повышает VII ступень натурального минора, а пентатоника использует пять разных ступеней.", "В относительном режиме здесь используется минор с До на тонике. В натуральном миноре III, VI и VII ступени звучат на полутон ниже одноимённого мажора."],
    sample: { label: "Гамма соль мажор", root: 67, kind: "major", notes: ascendingScale(67,"major") } },
  { id: "chords", title: "Трезвучия", icon: "chords", color: "green", level: "Гармония", detail: "Три ноты, четыре вида аккордов.",
    intro: "Трезвучие состоит из трёх разных ступеней. Для основных видов возьми приму, терцию и квинту от корня аккорда.",
    facts: ["Мажорное трезвучие строится от корня на 0, 4 и 7 полутонах. Минорное — на 0, 3 и 7.", "Уменьшённое использует 0, 3 и 6 полутонов, увеличенное — 0, 4 и 8. Перенос ноты на октаву сохраняет состав аккорда."],
    sample: { label: "Трезвучие до мажор", root: 60, kind: "major", notes: chordNotes(60,"major"), stacked: true } },
  { id: "open", title: "Открытые аккорды", icon: "guitar", color: "green", level: "Аппликатуры", detail: "Поставь пальцы на гриф и сыграй все нужные струны.",
    intro: "Аппликатура показывает, где зажимать струны. Цифра 0 означает открытую струну, × — струну, которую пропускают.",
    facts: ["Проводи по струнам от басовой к тонкой. Для Em звучат все шесть, а для Am — только с пятой по первую.", "В аппликатуре могут повторяться ноты в разных октавах. Состав трезвучия Em — E, G и B, даже если звучат все шесть струн."],
    sample: { label: "Открытая аппликатура Em", root: 40, shape:"Em", notes:Guitar.positions("Em").map(Guitar.pitch) } },
  { id: "degrees", title: "Ступени и функции", icon: "degrees", color: "peach", level: "Гармония", detail: "Тоника, субдоминанта и доминанта.",
    intro: "Ступень — место ноты в гамме. В соль мажоре G — I ступень, C — IV, D — V.",
    facts: ["Трезвучие I ступени — тоника. IV — субдоминанта, V — доминанта. Доминанта часто создаёт ощущение, что музыка хочет вернуться к тонике.", "Одна и та же нота меняет роль при смене тональности. G — тоника в соль мажоре и пятая ступень в до мажоре."],
    sample: { label: "Первая, четвёртая и пятая в соль мажоре", root: 67, kind: "major", notes: [67,72,74] } },
  { id: "progression", title: "Последовательности", icon: "progression", color: "lilac", level: "Гармония", detail: "Как соединять аккорды в тональности.",
    intro: "Последовательность — несколько аккордов по очереди. Римские цифры показывают ступени, от которых построены аккорды.",
    facts: ["В до мажоре I–IV–V–I звучит как C–F–G–C. При переносе аккорда на октаву его функция сохраняется.", "В мажоре трезвучие VI ступени минорное, поэтому его записывают строчной цифрой vi. В до мажоре I–V–vi–IV — это C–G–Am–F."],
    sample: { label: "Каденция V–I в до мажоре", root: 60, kind: "major", notes: [67,71,74,72,76,79], groups: [[67,71,74],[72,76,79]] } },
  ...guitarCourse.lessons,
  ...FullCourse.lessons,
];
const byId = Object.fromEntries(modules.map(module => [module.id, module]));
const coreGroups = FullCourse.groups.map(group => [group.title,group.ids.map(id => byId[id])]);
const coreModules = coreGroups.flatMap(([,group]) => group);
const extraModules = FullCourse.extraIds.map(id => byId[id]);
const modes = [
  { id:"read-score", title:"Читай и играй", icon:"note", color:"lilac", detail:"Пьесы курса и новые фразы с листа. Проверяй высоты и попадание в долю." },
  { id:"live-note", title:"Сыграй ноту на грифе", icon:"mic", color:"green", detail:"Найди ноту на указанной струне. После верного ответа через две секунды появится следующая." },
  { id:"changes", title:"Смена аккордов под метроном", icon:"intervals", color:"lilac", detail:"Сыграй четыре такта и узнай, на каких сменах попал в первую долю." },
  { id:"live-chord", title:"Сыграй аккорд", icon:"guitar", color:"peach", detail:"Сыграй открытый аккорд одним ударом. Аудиовход услышит его и даст следующее задание." },
  { id:"chord", title:"Собери аккорд", icon:"chords", color:"green", detail:"Найди на грифе три ноты с нужными интервалами." },
  { id:"scale", title:"Сыграй гамму", icon:"scales", color:"lilac", detail:"Собери восходящую гамму от тоники до октавы." },
  { id:"ear", title:"Узнай интервал", icon:"ear", color:"peach", detail:"Сравни две ноты на слух и найди расстояние между ними." },
  { id:"open", title:"Поставь открытый аккорд", icon:"guitar", color:"green", detail:"Вспомни аппликатуру и выбери, какие струны сыграть." },
  { id:"fret", title:"Найди ноту на грифе", icon:"guitar", color:"green", detail:"Найди нужную ноту на указанной струне." },
  { id:"degree", title:"Определи ступень", icon:"degrees", color:"lilac", detail:"Свяжи ноту с её местом в выбранной тональности." },
];
const defaults = {
  mode:"movable", xp:0, solved:0, streak:0, best:0, completed:[], readingCompleted:[], readingPlayed:[], quickEarned:false, muted:false,
  volume:50, bpm:90, beats:4, division:1, accent:true, audioDevice:"", inputOffsets:[], changeBests:{}, changeAutoTempo:false,
};
function readProgress() {
  let data;
  try { data = JSON.parse(localStorage.getItem(key)); } catch {}
  const result = { ...defaults, notePractice:NotePractice.settings(data?.notePractice), completed:[], readingCompleted:[], readingPlayed:[], inputOffsets:[], changeBests:{} };
  if (!data || typeof data !== "object") return result;
  for (const name of ["xp","solved","streak","best"]) {
    if (Number.isSafeInteger(data[name]) && data[name] >= 0) result[name] = data[name];
  }
  for (const name of ["muted","accent","quickEarned","changeAutoTempo"]) {
    if (typeof data[name] === "boolean") result[name] = data[name];
  }
  if (Array.isArray(data.completed)) result.completed = modules.map(module => module.id).filter(id => data.completed.includes(id));
  if (Array.isArray(data.readingCompleted)) result.readingCompleted = ReadingCourse.lessons.map(lesson => lesson.id).filter(id => data.readingCompleted.includes(id));
  if (Array.isArray(data.readingPlayed)) result.readingPlayed = ReadingCourse.lessons.map(lesson => lesson.id).filter(id => data.readingPlayed.includes(id));
  if (data.changeBests && typeof data.changeBests === "object") {
    for (const [id] of ChordChanges.presets) {
      const best = data.changeBests[id];
      if (Number.isInteger(best) && best >= ChordChanges.minTempo && best <= ChordChanges.maxTempo) result.changeBests[id] = best;
    }
  }
  if (typeof data.audioDevice === "string") result.audioDevice = data.audioDevice;
  if (Array.isArray(data.inputOffsets)) {
    result.inputOffsets = data.inputOffsets.filter(item => item && typeof item.device === "string"
      && Number.isInteger(item.offset) && item.offset >= minInputOffset && item.offset <= maxInputOffset);
  }
  if (data.mode === "fixed") result.mode = "fixed";
  if (Number.isInteger(data.volume)) result.volume = Math.max(0,Math.min(100,data.volume));
  if (Number.isInteger(data.bpm)) result.bpm = Math.max(30,Math.min(240,data.bpm));
  if ([2,3,4,5].includes(data.beats)) result.beats = data.beats;
  if ([1,2,3].includes(data.division)) result.division = data.division;
  return result;
}
let progress = readProgress();
function save() {
  try { localStorage.setItem(key, JSON.stringify(progress)); } catch {}
}

const state = {
  home: { selected: [], feedback: null, solved: false },
  lab: { root: 7, kind: "major", chord: "major", tab: "scale", instrument: "guitar", direction: "up", shape: "Em", selected: null },
  session: null,
  lessonSessions: new Map(),
};
const range = (start, end) => Array.from({ length: end - start + 1 }, (_, i) => start + i);
const random = values => values[Math.floor(Math.random() * values.length)];
const label = (pitch, context) => notation(pitch, { ...context, mode: progress.mode });
const rootName = pitch => roots[pc(pitch)];
const completedIn = (group,completed = progress.completed) => group.filter(module => completed.includes(module.id)).length;
const attr = value => String(value).replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;");

function route() {
  const [page, id, preset] = location.hash.slice(1).split("/");
  if (page === "play" && id === "changes") return {page,id,preset:Object.hasOwn(ChordChanges.sets,preset) ? preset : "pop"};
  if (page === "reading") return Object.hasOwn(ReadingCourse.byId,id) ? {page,id} : {page};
  if (page === "lesson" && Object.hasOwn(byId,id)) return { page, id };
  if (page === "lab" && ["scale","chord","shapes","tuning"].includes(id)) return { page, id };
  if (page === "play" && modes.some(mode => mode.id === id)) return { page, id };
  return { page: ["practice","lab","progress","metronome","audio-check"].includes(page) ? page : "course" };
}

function btn(action, text, { cls = "button", symbol, value, extra = "" } = {}) {
  return `<button type="button" class="${cls}" data-action="${action}"${value === undefined ? "" : ` data-value="${attr(value)}"`} ${extra}>${symbol ? icon(symbol, 18) : ""}${text}</button>`;
}

function link(href, text, cls = "button", symbol) {
  return `<a href="#${href}" class="${cls}">${symbol ? icon(symbol,18) : ""}${text}</a>`;
}

function runSound(notes, sequence = false, spacing, ring) {
  if (progress.muted || !progress.volume) {
    toast("Звук выключен. Увеличь громкость в верхней панели.");
    return;
  }
  stopLessonPlayback();
  play(notes, sequence, spacing, ring).catch(() => toast("Браузер не смог включить звук. Попробуй ещё раз."));
}

let toastTimer;
function toast(message) {
  const el = document.getElementById("toast");
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2800);
}

function say(message) {
  document.getElementById("announce").textContent = message;
}

function updateHeader(current) {
  const course = current.page === "course" || current.page === "lesson";
  const practice = current.page === "practice" || current.page === "play" || current.page === "audio-check";
  for (const item of document.querySelectorAll("[data-nav]")) {
    const active = item.dataset.nav === "course" ? course : item.dataset.nav === "practice" ? practice : current.page === item.dataset.nav;
    if (active) item.setAttribute("aria-current", "page");
    else item.removeAttribute("aria-current");
  }
  const movable = progress.mode === "movable";
  const change = document.getElementById("do-switch");
  change.innerHTML = `<span class="do-note">До</span><span>${movable ? "Относительное" : "Фиксированное"}</span>`;
  change.setAttribute("aria-label", `Текущий режим До — ${movable ? "относительный" : "фиксированный"}. Переключить режим`);
  document.getElementById("xp").innerHTML = `${icon("flame",17)} <strong>${progress.xp}</strong> XP`;
  document.getElementById("do-explainer").textContent = movable ? "Относительное До звучит как тоника выбранной тональности." : "Фиксированное До всегда звучит как C.";

}

function render({ focus = false, preserve = false } = {}) {
  const current = route();
  const active = document.activeElement;
  const activeAction = preserve && main.contains(active) ? active.dataset.action : undefined;
  const activeValue = activeAction ? active.dataset.value : undefined;
  const instrumentScroll = preserve ? main.querySelector(".piano-wrap,.fret-scroll")?.scrollLeft : undefined;
  updateHeader(current);
  if (current.page === "lesson") main.innerHTML = lessonPage(byId[current.id]);
  else if (current.page === "reading") main.innerHTML = current.id ? readingLessonPage(ReadingCourse.byId[current.id]) : readingHome();
  else if (current.page === "audio-check") main.innerHTML = audioCheckPage();
  else if (current.page === "play") main.innerHTML = current.id === "read-score" ? readingPlayPage() : playPage(current.id);
  else if (current.page === "practice") main.innerHTML = practicePage();
  else if (current.page === "lab") main.innerHTML = labPage();
  else if (current.page === "metronome") main.innerHTML = metronomePage();
  else if (current.page === "progress") main.innerHTML = progressPage();
  else main.innerHTML = coursePage();
  syncVolume();
  tuner.setMode(inputMode(current));
  syncMetronomeDock(current.page);
  syncAudioCapture();
  syncReadingPractice();
  const instrument = main.querySelector(".piano-wrap,.fret-scroll");
  if (instrument && instrumentScroll !== undefined) instrument.scrollLeft = instrumentScroll;
  if (focus) {
    window.scrollTo(0,0);
    main.focus({ preventScroll:true });
  } else if (activeAction) {
    const replacement = [...main.querySelectorAll("[data-action]")].find(el => el.dataset.action === activeAction && el.dataset.value === activeValue);
    if (replacement && !replacement.disabled) replacement.focus({ preventScroll:true });
  }
}

function classes(selected) {
  return new Set(selected.map(pc));
}

function piano({ root = 60, context = {}, marks = [], selected = [], count = 12, action = "piano", compact = false, disabled = false }) {
  const start = Math.floor(root / 12) * 12;
  const pitches = range(start, start + count);
  const black = [1,3,6,8,10];
  const whites = pitches.filter(pitch => !black.includes(pc(pitch)));
  const marked = classes(marks);
  function pianoKey(pitch, isBlack, position = "") {
    const note = label(pitch, context);
    const isSelected = selected.includes(pitch);
    const isMarked = marked.has(pc(pitch));
    const shift = [...note.name.slice(1)].reduce((sum, sign) => sum + (sign === "♯" ? 1 : -1), 0);
    const octave = Math.floor((pitch - shift) / 12) - 1;
    return `<button type="button" data-action="${action}" data-value="${pitch}" aria-label="${note.name}${octave}, ${note.syllable}" aria-pressed="${isSelected}" class="piano-key ${isBlack ? "black" : "white"} ${isMarked ? "marked" : ""}" ${position} ${disabled ? "disabled" : ""}><span>${note.name}</span><small>${note.syllable}</small></button>`;
  }
  return `<div class="piano-wrap"><div class="piano ${compact ? "compact" : ""}" style="--whites:${whites.length}" role="group" aria-label="Клавиатура">
    <div class="white-keys">${whites.map(pitch => pianoKey(pitch,false)).join("")}</div>
    ${pitches.filter(pitch => black.includes(pc(pitch))).map(pitch => {
      const left = whites.filter(note => note < pitch).length;
      return pianoKey(pitch,true,`style="--position:${left}"`);
    }).join("")}
  </div></div>`;
}

function fretboard({ context, marks = [], positions = [], selected = [], action = "lab-fret", disabled = false, lastFret = 12, showNames = true, activeStrings }) {
  const marked = classes(marks);
  return `<div class="fret-scroll"><div class="fretboard ${lastFret < 12 ? "fret-compact" : ""}" style="--columns:${lastFret+1}" role="group" aria-label="Гриф гитары в стандартном строе">
    ${openStrings.map((open,i) => `<div class="fret-row" style="--line:${1 + i * 0.32}px">
      <span class="string-number">${i+1} <small>${activeStrings && !activeStrings.has(i) ? "×" : rootName(open)}</small></span>
      ${range(0,lastFret).map(fret => {
        const pitch = open + fret;
        const position = `${i}:${fret}`;
        const active = selected.includes(position);
        const mark = positions.includes(position) || marked.has(pc(pitch));
        const note = label(pitch, context);
        return `<button type="button" class="fret ${mark ? "marked" : ""}" aria-pressed="${active}" data-action="${action}" data-value="${i}:${fret}" aria-label="${i+1} струна, лад ${fret}${!showNames ? "" : `, ${note.name}, ${note.syllable}`}" ${disabled ? "disabled" : ""}><span>${mark && showNames ? note.syllable : active ? fret : ""}</span></button>`;
      }).join("")}</div>`).join("")}
    <div class="fret-numbers"><span>Лад</span>${range(0,lastFret).map(i => `<span>${i}</span>`).join("")}</div>
  </div></div>`;
}

function noteChips(notes, context, placeholders = 0) {
  return `<div class="note-chips">${notes.map(pitch => {
    const note = label(pitch, context);
    return `<span><b>${note.name}</b> ${note.syllable}</span>`;
  }).join("")}${range(1,Math.max(0,placeholders - notes.length)).map(() => '<span class="empty-slot" aria-hidden="true">+</span>').join("")}</div>`;
}

function sectionHeading(title, description = "", eyebrow = "") {
  return `<header class="page-heading">${eyebrow ? `<p class="eyebrow">${eyebrow}</p>` : ""}<h1>${title}</h1>${description ? `<p>${description}</p>` : ""}</header>`;
}

function courseMeter(done,total,noun) {
  return `<div class="completion"><span>${done} из ${total} ${noun}</span><span class="progress-line"><i style="width:${100*done/total}%"></i></span></div>`;
}

function pathCards(group,{ordered,completed,href,next}) {
  return `<ol class="path-cards">${group.map(module => {
    const done = completed.includes(module.id);
    const step = ordered.indexOf(module)+1;
    return `<li><a href="#${href}/${module.id}" class="module path-card${module === next ? " path-next" : ""}">
      ${step ? `<span class="path-step" aria-label="Шаг ${step}">${step}</span>` : `<span class="tile-icon ${module.color}">${icon(module.icon,19)}</span>`}
      <div><h4>${module.title}</h4><p>${module.detail}</p></div>
      ${done || module === next ? `<span class="card-status path-status ${done ? "done" : ""}">${done ? `${icon("check",15)} Пройдено` : "Следующий шаг"}</span>` : ""}
    </a></li>`;
  }).join("")}</ol>`;
}

function coursePage() {
  const home = state.home;
  const context = { root:40, scale:scales.minor };
  const next = coreModules.find(module => !progress.completed.includes(module.id));
  const done = completedIn(coreModules);
  return `<section class="hero">
    <div class="hero-content">
      <p class="eyebrow"><span class="mini-wave" aria-hidden="true">▂▅▃</span> МУЗЫКАЛЬНАЯ ТЕОРИЯ ДЛЯ ГИТАРЫ</p>
      <h1>Теория<br>на грифе<span>.</span></h1>
      <p>Найди ноты на струнах, собери аккорд и сыграй гамму под метроном. Всё можно сразу проверить на гитаре.</p>
      <div class="actions">${link(next ? "lesson/"+next.id : "reading",next ? (done ? "Продолжить основной курс" : "Начать основной курс") : "Начать читать ноты","button lime","play")}${link("practice","К упражнениям","button hero-quiet")}</div>
    </div>
    <div class="hero-visual" aria-hidden="true"><span class="hero-frame"></span></div>
  </section>
  <div class="dashboard">
    <section class="course-list" aria-labelledby="course-title">
      <div class="section-heading"><div><h2 id="course-title">Основной маршрут</h2><p>${coreModules.length} тем в четырёх этапах. От первого чистого звука до своего аккомпанемента и мелодии.</p></div>${courseMeter(done,coreModules.length,"тем")}</div>
      ${coreGroups.map(([title,group],i) => `<section class="course-group"><div class="stage-heading"><h3>${title}</h3><span>${completedIn(group)} / ${group.length}</span></div><p class="stage-outcome">${FullCourse.groups[i].outcome}</p>
        ${pathCards(group,{ordered:coreModules,completed:progress.completed,href:"lesson",next})}</section>`).join("")}
      <section class="course-extras" aria-labelledby="course-extras-title">
        <div class="section-heading"><div><h2 id="course-extras-title">Дополнительные темы</h2><p>На потом. Выбирай после подходящей темы основного маршрута. Риффы, блюз, лады и собственная композиция.</p></div>${courseMeter(completedIn(extraModules),extraModules.length,"тем")}</div>
        ${pathCards(extraModules,{ordered:[],completed:progress.completed,href:"lesson"})}
      </section>
    </section>
    <aside class="course-side">
      <section class="panel course-reading">
        <span class="tile-icon lilac">${icon("note",22)}</span>
        <h2>Чтение с нотного стана</h2><p>${ReadingCourse.lessons.length} уроков от открытых струн до аккордов, двух голосов и самостоятельного чтения. Можно проходить параллельно с основным курсом.</p>
        <div>${link("reading","Открыть курс чтения","button primary")}</div>
      </section>
      <section class="quick" aria-labelledby="quick-title">
      <p class="eyebrow"><span class="tile-mini">${icon("chords",16)}</span> БЫСТРАЯ ПРАКТИКА</p>
      <h2 id="quick-title">Поставь аккорд Em</h2>
      <p>Зажми пятую и четвёртую струны на втором ладу. Для остальных выбери лад 0.</p>
      ${fretboard({ context, selected:home.selected, action:"quick-note", lastFret:3, showNames:false })}
      <p class="fret-help">Нажми на лад ещё раз, чтобы снять палец.</p>
      ${feedback(home.feedback)}
      <div class="actions">${btn("quick-check","Проверить",{cls:"button primary",extra:home.solved || home.selected.length !== 6 ? "disabled" : ""})}${btn("quick-reset","Сбросить",{cls:"button subtle",extra:!home.selected.length ? "disabled" : ""})}</div>
      </section>
    </aside>
  </div>`;
}

function feedback(value) {
  return value ? `<p class="feedback ${value.kind}" role="status">${value.kind === "good" ? icon("check",17) : ""}${value.text}</p>` : "";
}

function choice(prompt, choices, answer, explanation, root = 60) {
  return { type:"choice", prompt, choices, answer, explanation, root };
}

function lessonTasks(id) {
  const data = {
    notes: [
      choice("Как звучит открытая пятая струна?",["E","A","D"],1,"Пятая открытая струна — A (Ля в фиксированном До)."),
      choice("Какая нота на первом ладу шестой струны?",["E","F","F♯"],1,"Шестая струна открыто даёт E. Первый лад повышает звук на полутон до F."),
      choice("Сколько полутонов от открытой струны до 12-го лада?",["6","7","12"],2,"Каждый лад добавляет полутон, а 12 полутонов дают октаву."),
    ],
    intervals: [
      choice("Сколько полутонов в большой терции?",["3","4","5"],1,"Большая терция — 4 полутона. Например, C–E."),
      choice("Какой интервал образуют C и G выше неё?",["Большая терция","Чистая кварта","Чистая квинта"],2,"Между C и G семь полутонов, это чистая квинта."),
      earTask(60,3,[3,4,7]),
    ],
    scales: [
      choice("Какие первые два шага в мажорной гамме?",["Тон, тон","Полутон, тон","Тон, полутон"],0,"Мажор начинается с двух целых тонов."),
      choice("Что меняется при переходе из натурального минора в гармонический?",["Повышается VII ступень","Понижается III ступень","Повышается VI ступень"],0,"Гармонический минор повышает VII ступень на полутон."),
      scaleTask(67,"major"),
    ],
    chords: [
      choice("Какие интервалы от корня образуют мажорное трезвучие?",["0, 3, 7","0, 4, 7","0, 3, 6"],1,"Корень, большая терция и чистая квинта образуют мажорное трезвучие."),
      chordTask(60,"major"),
      chordTask(62,"minor"),
    ],
    open: [
      choice("Что означает × в аппликатуре?",["Сыграть открытую струну","Пропустить струну","Зажать струну на первом ладу"],1,"Струну с × пропускают. Цифра 0 означает открытую струну."),
      shapeTask("Em"),
      shapeTask("Am"),
    ],
    degrees: [
      choice("Как называется первая ступень?",["Доминанта","Тоника","Субдоминанта"],1,"Тоника — первая ступень и центр тональности."),
      degreeTask(67,4),
      choice("Какой аккорд чаще всего ведёт обратно к тонике?",["V","I","iii"],0,"V — доминанта. В мажоре её терция тяготеет к тонике."),
    ],
    progression: [
      choice("Из каких аккордов состоит I–IV–V–I в до мажоре?",["C–G–F–C","C–F–G–C","Am–F–G–C"],1,"В до мажоре I — C, IV — F, V — G."),
      choice("Как называется аккорд vi в до мажоре?",["Am","A","Em"],0,"VI ступень — A, а трезвучие от неё — A–C–E, ля минор."),
      choice("Куда приходит последовательность G–C в до мажоре?",["Из I в IV","Из IV в V","Из V в I"],2,"G — доминанта, C — тоника."),
    ],
  };
  const tasks = data[id] ?? guitarCourse.tasks(id) ?? FullCourse.tasks(id);
  return tasks.concat(FullCourse.extraTasks[id]?.() ?? []);
}

function chordTask(root, kind) {
  return { type:"chord", root, kind, prompt:`Собери трезвучие от ${rootName(root)}. Вид — ${chords[kind].name.toLowerCase()}.`,
    answer:chordNotes(root,kind), explanation:`Интервалы от корня в полутонах — ${chords[kind].offsets.join(" · ")}.` };
}
function scaleTask(root, kind) {
  return { type:"scale", root, kind, prompt:`Сыграй гамму от ${rootName(root)}. Вид — ${scales[kind].name.toLowerCase()}.`,
    answer:ascendingScale(root,kind), explanation:`Рисунок гаммы — ${scales[kind].formula}.` };
}
function shapeTask(shape) {
  return { type:"shape", root:40, shape, prompt:`Поставь открытый аккорд ${shape}.`, explanation:Guitar.shapes[shape].tip };
}
function earTask(root, distance, options) {
  const task = choice("Какой интервал звучит?", options.map(n => intervals[n]), options.indexOf(distance), `${intervals[distance]} — ${intervalNote(distance)}.`, root);
  return { ...task, audio:[root,root+distance] };
}
function degreeTask(root,index) {
  const pitch = ascendingScale(root,"major")[index];
  return choice(`Какая ступень в гамме ${rootName(root)} мажор соответствует ноте ${notation(pitch,{root,scale:scales.major}).name}?`, roman, index, `В этой гамме это ${roman[index]} ступень.`, root);
}
function practiceTask(id) {
  const root = random(range(60,71));
  if (id === "open") return shapeTask(random(Object.keys(Guitar.shapes)));
  if (id === "chord") return chordTask(root,random(Object.keys(chords)));
  if (id === "scale") return scaleTask(root,random(Object.keys(scales)));
  if (id === "ear") {
    const options = random([[1,2,3,4],[3,4,5,7],[5,7,8,12],[4,7,9,12]]);
    return earTask(root,random(options),options);
  }
  if (id === "degree") return degreeTask(root,random(range(0,6)));
  const string = random(range(0,5));
  const pitch = openStrings[string] + random(range(0,11));
  return { type:"fret", root:60, string, pitch, prompt:`Найди ноту ${rootName(pitch)} на ${string+1}-й струне.`, explanation:`На этой струне нота находится на ${pitch-openStrings[string]}-м ладу. Каждый лад прибавляет полутон.` };
}

function sessionFor(id, lesson) {
  if (state.session?.id !== id || state.session.lesson !== lesson) {
    state.session = (lesson && state.lessonSessions.get(id)) || {
      id, lesson, index:0, selected:[], feedback:null, solved:false, hint:false, correct:0, clean:0, done:false, wrong:false,
      ...(isLivePractice(id) ? {target: nextLiveTarget(id)} : {tasks:lesson === "reading" ? ReadingCourse.byId[id].tasks : lesson ? lessonTasks(id) : range(1,5).map(() => practiceTask(id))}),
    };
    if (lesson) state.lessonSessions.set(id,state.session);
  }
  return state.session;
}

function workMeter(session) {
  return `<div class="round-meter" aria-label="Задание ${session.index+1} из ${session.tasks.length}">${session.tasks.map((_,i) => `<span class="${i < session.index || (i === session.index && session.solved) ? "is-done" : i === session.index ? "is-current" : ""}"></span>`).join("")}</div>`;
}

function taskView(session) {
  if (isLivePractice(session.id)) return livePracticeView(session);
  if (session.done) {
    const reading = session.lesson === "reading";
    const path = reading ? ReadingCourse.lessons : coreModules.includes(byId[session.id]) ? coreModules : extraModules;
    const next = session.lesson ? path[path.findIndex(module => module.id === session.id)+1] : null;
    const href = reading ? "reading" : "lesson";
    return `<section class="panel result">
      <span class="tile-icon green">${icon("star",24)}</span>
      <h2>${session.lesson ? "Задания темы пройдены" : "Раунд завершён"}</h2>
      <p>Решено ${session.correct} из ${session.tasks.length}. С первой попытки — ${session.clean}.</p>
      <div class="actions">${next ? link(href+"/"+next.id,"Следующая тема","button primary") : link(reading ? "reading" : session.lesson ? "course" : "practice",session.lesson ? "К курсу" : "К тренировкам","button primary")}${btn("restart","Повторить",{cls:"button subtle"})}</div>
    </section>`;
  }
  const task = session.tasks[session.index];
  const context = {
    root:task.root,
    scale:task.type === "chord" ? {offsets:chords[task.kind].offsets,steps:[0,2,4]} : scales[task.kind],
    names:task.type === "chord" ? chordSpellings(task.root,task.kind) : undefined,
  };
  const noteInputs = task.type === "chord" || task.type === "scale";
  const shape = task.type === "shape";
  const staffFret = task.type === "staff-fret";
  const staffStack = task.type === "staff-stack";
  const picked = noteInputs || staffFret || staffStack ? session.selected.length === task.answer.length : session.selected.length > 0;
  const hint = task.type !== "scale" ? task.explanation : `${task.explanation} Т — тон, П — полутон.`;
  return `<section class="panel exercise" id="exercise" aria-labelledby="exercise-title">
    <div class="exercise-header"><p class="eyebrow">ЗАДАНИЕ ${session.index+1} ИЗ ${session.tasks.length}</p>${workMeter(session)}</div>
    <h2 id="exercise-title">${task.prompt}</h2>
    ${task.notation ? Staff.render(task.notation,{picked:staffFret && !picked ? task.addresses[session.selected.length] : -1}) : ""}
    ${staffFret ? `<p>${task.positionGuide ?? "Выбери лад в первой позиции, включая открытые струны."} Важна точная октава. <b>Выбрано ${session.selected.length} из ${task.answer.length}.</b></p>` : ""}
    ${staffStack ? `<p>Выбери ${task.answer.length} точные высоты на разных струнах. Порядок свободный, октавы должны совпасть с записью.</p>` : ""}
    ${task.audio ? `<div class="listen-block">${btn("listen","Послушать интервал",{cls:"button lime",symbol:"sound"})}<span>Можно повторять сколько угодно.</span></div>` : ""}
    ${task.choices ? `<div class="choices" role="group" aria-label="Варианты ответа">${task.choices.map((option,i) => btn("choose",option,{ cls:"choice", value:i, extra:`aria-pressed="${session.selected[0] === i}" ${session.solved ? "disabled" : ""}`})).join("")}</div>` : ""}
    ${noteInputs ? `<p>${task.type === "chord" ? "Выбери три разные ноты на любых струнах. Порядок свободный." : "Начни с тоники в любой октаве. Каждая следующая нота должна звучать выше предыдущей."}</p>${noteChips(session.selected.map(Guitar.pitch),context,task.answer.length)}` : ""}
    ${shape ? '<p>На каждой звучащей струне выбери один лад. Для открытой струны нажми 0, остальные оставь без отметки.</p>' : ""}
    ${noteInputs || shape || staffFret || staffStack || task.type === "fret" ? fretboard({context,selected:session.selected,action:"answer-fret",disabled:session.solved,lastFret:staffFret || staffStack || shape ? (task.lastFret ?? 4) : 12,showNames:noteInputs,marks:noteInputs && session.hint ? task.answer : [],
      positions:shape && session.hint ? (task.positions ?? Guitar.positions(task.shape)) : []}) : ""}
    ${session.hint && !session.solved ? `<p class="hint">${hint}</p>` : ""}
    ${feedback(session.feedback)}
    <div class="actions">
      ${session.solved ? btn("next","Дальше",{cls:"button primary"}) : btn("check","Проверить",{cls:"button primary",extra:picked ? "" : "disabled"})}
      ${!session.solved && (noteInputs || shape || staffFret || staffStack) ? btn("clear",task.type === "scale" || staffFret ? "Убрать последнюю" : "Очистить",{cls:"button subtle",extra:session.selected.length ? "" : "disabled"}) : ""}
      ${session.solved ? "" : btn("hint",session.hint ? "Скрыть подсказку" : "Подсказка",{cls:"button subtle",extra:`aria-expanded="${session.hint}"`})}
    </div>
  </section>`;
}

function tabExample(sample) {
  const columns = sample.columns;
  return `<div class="tab-scroll" tabindex="0" role="region" aria-label="Табулатура, столбцы слева направо"><table class="guitar-tab">
    <caption>Струны от тонкой к толстой</caption>
    <thead><tr><th scope="col">Стр.</th>${sample.counts.map((count,i) => `<th scope="col" ${sample.playable ? `data-example-column="${i}"` : ""}>${count}</th>`).join("")}</tr></thead>
    <tbody>${openStrings.map((open,i) => `<tr><th scope="row">${i+1} · ${rootName(open)}</th>${columns.map((positions,column) => {
      const position = positions.find(mark => mark.startsWith(i + ":"));
      return `<td ${sample.playable ? `data-example-column="${column}"` : ""}>${position ? `<b>${position.split(":")[1]}</b>` : '<span aria-label="пропустить">—</span>'}</td>`;
    }).join("")}</tr>`).join("")}</tbody></table></div><p class="tab-caption">${sample.caption}</p>
    <details class="tab-key"><summary>Как читать табулатуру</summary><p>Верхняя линия — тонкая первая струна. Читай слева направо. Цифра на линии указывает лад, 0 — открытую струну. Ноты одного столбца играй вместе. Пустой столбец означает пропуск удара.</p></details>`;
}

function bluesChart(sample) {
  const names = [...new Set(sample.counts)];
  return `<ol class="blues-chart" aria-label="Последовательность аккордов по тактам">${sample.counts.map((name,i) =>
    `<li data-example-column="${i}"><small>Такт ${i+1}</small><b>${name}</b></li>`).join("")}</ol><p class="tab-caption">${sample.caption}</p>
    <details class="tab-key"><summary>Аппликатуры трёх аккордов</summary>
      ${tabExample({counts:names,columns:names.map(name => sample.columns[sample.counts.indexOf(name)]),caption:"В каждом аккорде звучат две струны."})}
    </details>`;
}

function lessonPage(module) {
  const session = sessionFor(module.id,true);
  const sample = module.sample;
  const core = coreModules.indexOf(module);
  const position = core >= 0 ? "Основной маршрут · шаг "+(core+1)+" из "+coreModules.length : "Дополнительная тема";
  const drill = guitarCourse.practice[module.id] ?? FullCourse.practice[module.id];
  const context = { root:sample.root, scale:scales[sample.kind], names:sample.stacked ? chordSpellings(sample.root,sample.kind) : {} };
  return `<div class="inner-page">
    <a class="breadcrumb" href="#course">Все темы</a>
    ${sectionHeading(module.title,module.detail,position)}
    <section class="panel theory">
      <div><h2>Теория</h2><p>${module.intro}</p><ul>${module.facts.map(fact => `<li>${fact}</li>`).join("")}</ul></div>
      <div class="example">
        <h3>${sample.label}</h3>
        ${sample.bars ? bluesChart(sample) : sample.columns ? tabExample({...sample,playable:true}) : sample.shape ? shapeBoard(sample.shape) : noteChips(sample.notes,context)}
        ${module.id === "notes" ? link("lab/tuning","Строй и открытые струны","button subtle") : ""}
        ${sample.columns ? lessonPlayer(sample,session) : `<div class="actions">${btn("sample","Послушать",{cls:"button lime",symbol:"sound"})}${module.id === "scales" ? link("lab","Другие гаммы","button subtle") : ""}</div>`}
      </div>
    </section>
    <section class="panel hands-on"><div><p class="eyebrow">С ГИТАРОЙ В РУКАХ</p><h2>${drill.title}</h2></div>
      <ol>${drill.steps.map(step => `<li>${step}</li>`).join("")}</ol>
      <div class="drill-check"><strong>Проверь себя</strong><p>${drill.check}</p></div>
      <div class="actions">${drill.tempo ? btn("lesson-tempo",metronome.active ? "Остановить метроном" : "Метроном · "+drill.tempo+" уд/мин",{cls:"button lime",value:drill.tempo}) : ""}
        ${link(drill.link[0],drill.link[1],"button subtle")}</div>
    </section>
    <section class="panel lesson-readiness"><h2>Перед переходом дальше</h2><p>${drill.check}</p>
      <p>Проверь это на гитаре после заданий. Если движение или ритм пока не получается, повтори один короткий участок медленнее.</p></section>
    ${taskView(session)}
  </div>`;
}

function practicePage() {
  return `<div class="inner-page practice-page">
    ${sectionHeading("Тренировка")}
    <div class="practice-grid">${modes.map(mode => `<a href="#play/${mode.id}" class="module practice-card">
      <span class="tile-icon ${mode.color}">${icon(mode.icon,24)}</span><h2>${mode.title}</h2><p>${mode.detail}</p>
      <span class="practice-start">Начать ${icon("play",15)}</span></a>`).join("")}</div>
  </div>`;
}
function playPage(id) {
  const mode = modes.find(mode => mode.id === id);
  return `<div class="inner-page">
    <a class="breadcrumb" href="#practice">Все тренировки</a>
    ${sectionHeading(mode.title,mode.detail)}
    ${id === "fret" ? `<div class="practice-switch">${link("play/live-note","Сыграть на настоящей гитаре","button subtle","mic")}</div>` : ""}
    ${id === "changes" ? changesPage() : taskView(sessionFor(id,false))}
  </div>`;
}

function isChangesPage() {
  const {page,id} = route();
  return page === "play" && id === "changes";
}

function optionList(items, value) {
  return items.map(([key,title]) => `<option value="${key}" ${String(key) === String(value) ? "selected" : ""}>${title}</option>`).join("");
}
function labPage() {
  if (state.lab.tab === "tuning" || state.lab.tab === "shapes") return guitarReferencePage();
  const lab = state.lab;
  const scaleTab = lab.tab === "scale";
  const root = lab.root + 60;
  const guitar = lab.instrument === "guitar";
  const notes = scaleTab ? ascendingScale(root,lab.kind) : chordNotes(root,lab.chord);
  const context = {root, scale:scaleTab ? scales[lab.kind] : {offsets:chords[lab.chord].offsets,steps:[0,2,4]},
    names:scaleTab ? {} : chordSpellings(root,lab.chord)};
  const active = lab.selected === null ? null : guitar ? label(fretPitch(lab.selected),context) : label(lab.selected,context);
  return `<div class="inner-page lab">
    ${sectionHeading("Инструменты","Разбирай гаммы и аккорды на грифе. Здесь же можно сверить строй гитары.")}
    <section class="panel lab-panel">
      ${guitarLabTabs()}
      <div class="lab-controls">
        <label>${scaleTab ? "Тоника" : "Корень"}<select id="lab-root">${optionList(roots.map((name,i) => [i,name]),lab.root)}</select></label>
        <label>${scaleTab ? "Вид гаммы" : "Вид трезвучия"}<select id="lab-kind">${scaleTab ? optionList(Object.entries(scales).map(([k,s]) => [k,s.name]),lab.kind) : optionList(Object.entries(chords).map(([k,c]) => [k,c.name]),lab.chord)}</select></label>
      </div>
      <div class="lab-summary">
        <div><h2>${rootName(root)} · ${(scaleTab ? scales[lab.kind] : chords[lab.chord]).name}</h2>
        <p>${scaleTab ? scales[lab.kind].formula + " · Т — тон, П — полутон" : "Полутоны от корня · " + chords[lab.chord].offsets.join(" · ")}</p></div>
        <div class="actions">${btn("lab-play",scaleTab ? "Сыграть гамму" : "Сыграть аккорд",{cls:"button lime",symbol:"sound"})}${scaleTab ? "" : btn("lab-arp","По нотам",{cls:"button subtle",symbol:"play"})}</div>
      </div>
      ${scaleTab ? `<div class="scale-playback"><label for="scale-direction">Направление</label><select id="scale-direction">${optionList([["up","Вверх"],["down","Вниз"],["both","Вверх и вниз"]],lab.direction)}</select><a href="#metronome">Темп · ${progress.bpm} BPM</a></div>` : ""}
      ${noteChips(notes,context)}
      <p class="mode-context">${progress.mode === "movable" ? `Относительное До = ${rootName(root)}` : "Фиксированное До = C"}</p>
      <div class="instrument-head"><div class="segmented" role="group" aria-label="Инструмент">${btn("instrument","Гриф",{value:"guitar",cls:"segment",symbol:"guitar",extra:`aria-pressed="${guitar}"`})}${btn("instrument","Клавиши",{value:"piano",cls:"segment",symbol:"chords",extra:`aria-pressed="${!guitar}"`})}</div><span>${active ? `${active.name} · ${active.syllable}` : "Нажми любую ноту"}</span></div>
      ${guitar ? fretboard({context,marks:notes,selected:lab.selected === null ? [] : [lab.selected],action:"lab-fret"}) : piano({root,context,marks:notes,selected:lab.selected === null ? [] : [lab.selected],count:24,action:"lab-key"})}
    </section>
  </div>`;
}

function shapeBoard(name, selected = [], action = "") {
  const positions = Guitar.positions(name);
  const activeStrings = new Set(positions.map(position => Number(position.split(":")[0])));
  return fretboard({
    context:{root:Guitar.pitch(positions[0])}, positions, selected, lastFret:4, activeStrings,
    action:action || "lab-fret", disabled:!action,
  });
}

function guitarLabTabs() {
  return `<nav class="segmented lab-tabs" aria-label="Инструменты гитариста">${[
    ["scale","Гаммы"],["chord","Трезвучия"],["shapes","Аппликатуры"],["tuning","Строй"],
  ].map(([id,title]) => `<a class="segment" href="#lab/${id}"${state.lab.tab === id ? ' aria-current="page"' : ''}>${title}</a>`).join("")}</nav>`;
}

function guitarReferencePage() {
  const lab = state.lab;
  return `<div class="inner-page lab">
    ${sectionHeading("Инструменты","Разбирай гаммы и аккорды на грифе. Здесь же можно сверить строй гитары.")}
    <section class="panel lab-panel">
      ${guitarLabTabs()}
      ${lab.tab === "tuning" ? `${tunerPanel()}<div class="lab-summary">
          <div><h2>Эталонные звуки струн</h2><p>Выбери струну, чтобы услышать ноту стандартного строя. От самой толстой к самой тонкой — E–A–D–G–B–E.</p></div>
          ${btn("tune-all","Все струны",{cls:"button lime",symbol:"sound"})}
        </div>
        <div class="string-tuner" role="group" aria-label="Открытые струны">
          ${[...openStrings].reverse().map((pitch,i) => {
            const note = notation(pitch);
            return btn("tune-string",`<small>Струна ${6-i}</small><b>${note.name}${Math.floor(pitch/12)-1}</b><span>${note.syllable}</span>`,{value:pitch,cls:"tune-string",extra:`aria-pressed="${lab.selected === pitch}"`});
          }).join("")}
        </div>` : `
        <div class="lab-controls"><label>Открытый аккорд<select id="guitar-shape">${optionList(Object.keys(Guitar.shapes).map(name => [name,name]),lab.shape)}</select></label></div>
        <div class="lab-summary">
          <div><h2>Аппликатура ${lab.shape}</h2><p>${Guitar.shapes[lab.shape].tip}</p></div>
          ${btn("shape-play","Сыграть аккорд",{cls:"button lime",symbol:"sound"})}
        </div>
        ${shapeBoard(lab.shape,lab.selected === null ? [] : [lab.selected],"shape-note")}
        <p class="fret-help">0 — открытая струна. × у номера струны означает, что её нужно пропустить.</p>`}
    </section>
  </div>`;
}

function tunerPanel() {
  return `<section class="live-tuner" aria-labelledby="tuner-title">
    <div class="tuner-display" id="tuner-display">
      <div class="tuner-reading" aria-label="Измерение высоты ноты">
        <output id="tuner-note" aria-live="off">—</output>
        <output id="tuner-cents" aria-live="off">— центов</output>
      </div>
      <div class="tuner-meter" aria-hidden="true">
        <div class="tuner-track"><span class="tuner-center"></span><span class="tuner-marker" id="tuner-marker" hidden></span></div>
        <div class="tuner-scale"><span>−50</span><span>0</span><span>+50</span></div>
      </div>
      <span class="tuner-result" id="tuner-result"></span>
    </div>
    <div class="tuner-controls">
      <header><h2 id="tuner-title">Хроматический тюнер</h2><span>A4 = 440 Гц</span></header>
      <p>Сыграй одну струну и заглуши остальные.</p>
      <p id="tuner-status" class="tuner-status" role="status"></p>
    </div>
  </section>`;
}

function paintTunerPitch(reading) {
  const display = document.getElementById("tuner-display");
  if (!display) return;
  const note = document.getElementById("tuner-note");
  const cents = document.getElementById("tuner-cents");
  const marker = document.getElementById("tuner-marker");
  const result = document.getElementById("tuner-result");
  const offset = reading?.cents ?? 0;
  const inTune = Boolean(reading && Math.abs(offset) <= 3);
  const sign = offset > 0 ? "+" : offset < 0 ? "−" : "";
  note.textContent = reading ? reading.note + reading.octave : "—";
  cents.textContent = reading ? sign + Math.abs(offset) + " ¢" : "— центов";
  marker.hidden = !reading;
  marker.style.left = Math.max(0, Math.min(100, 50 + offset)) + "%";
  display.classList.toggle("in-tune", inTune);
  result.textContent = reading ? (inTune ? "В строе" : offset < 0 ? "Ниже ноты" : "Выше ноты") : "";
}

function isLivePractice(id) {
  return id === "live-note" || id === "live-chord";
}

function nextLiveTarget(id, previous) {
  if (id === "live-note") return NotePractice.next(previous);
  const targets = Object.keys(Guitar.shapes);
  return random(targets.filter(target => target !== previous));
}

function targetNames(session) {
  const chord = session.target;
  const root = {A:"Ля", C:"До", D:"Ре", E:"Ми", G:"Соль"}[chord[0]];
  return {name:chord, syllable:root + (chord.endsWith("m") ? " минор" : " мажор")};
}

function livePracticeView(session) {
  if (session.id === "live-note") return NotePractice.view(session);
  const {name, syllable} = targetNames(session);
  return `<section class="panel exercise live-note" aria-labelledby="exercise-title">
    <p id="live-note-count" class="eyebrow">Верных ответов · ${session.correct}</p>
    <div class="live-note-target${session.solved ? " solved" : ""}">
      <p id="live-note-cue" role="status">${session.solved ? "Верно!" : "Сыграй"}</p>
      <h2 id="exercise-title" aria-live="polite">${name}</h2>
      <span id="live-note-syllable">${syllable}</span>
    </div>
    <p id="live-note-heard" class="live-note-heard"></p>
    <div id="live-note-feedback">${session.solved ? "" : feedback(session.feedback)}</div>
    <p id="tuner-status" class="tuner-status" role="status"></p>
    ${btn("note-signals","Звуки ответа",{cls:"note-switch",extra:`role="switch" aria-checked="${progress.notePractice.signals}"`})}
    ${session.id === "live-chord" ? `<details class="chord-help"><summary>Как поставить аккорд</summary><div data-chord-help>${chordHint(session.target)}</div></details>
      <p class="supported-chords">Открытые аккорды · ${Object.keys(Guitar.shapes).join(" · ")}. Стандартный строй, чистый звук.</p>` : ""}
  </section>`;
}

function chordHint(name) {
  return `<p>${Guitar.shapes[name].tip}</p>${shapeBoard(name)}`;
}

function isLivePracticePage() {
  const current = route();
  return current.page === "play" && isLivePractice(current.id);
}

function updateLiveTarget(session) {
  if (session.id === "live-note") return NotePractice.update(session);
  const target = main.querySelector(".live-note-target");
  if (!target) return;
  const {name, syllable} = targetNames(session);
  target.classList.toggle("solved", session.solved);
  document.getElementById("live-note-count").textContent = "Верных ответов · " + session.correct;
  document.getElementById("live-note-cue").textContent = session.solved ? "Верно!" : "Сыграй";
  document.getElementById("exercise-title").textContent = name;
  document.getElementById("live-note-syllable").textContent = syllable;
  document.getElementById("live-note-feedback").innerHTML = "";
  const help = main.querySelector("[data-chord-help]");
  if (help && !session.solved) help.innerHTML = chordHint(name);
  paintHeardSound(null);
}

function showNextLiveTarget(session,manual=false) {
  if (state.session !== session) return;
  clearTimeout(session.nextTimer);
  session.hint = false;
  session.recorded = false;
  if (session.id === "live-note") NotePractice.stopVoice();
  session.target = nextLiveTarget(session.id,session.target);
  session.feedback = null;
  session.solved = false;
  session.wrong = false;
  session.lastHeard = tuner.state.reading?.chord ?? tuner.state.reading?.midi ?? null;
  session.ignoreHeldNote = session.lastHeard !== null;
  session.candidate = null;
  if (isLivePracticePage()) {
    updateLiveTarget(session);
    if (session.id === "live-note" && (manual || tuner.state.phase === "listening")) NotePractice.prompt(session);
  }
}

function receivePracticePitch(reading) {
  const session = state.session;
  if (!isLivePracticePage() || session?.id !== route().id || session.solved) return;
  if (!reading) {
    session.lastHeard = null;
    session.candidate = null;
    session.ignoreHeldNote = false;
    paintHeardSound(null);
    return;
  }
  const isChord = session.id === "live-chord";
  if (NotePractice.blocked()) return;
  const heard = isChord ? reading.chord : reading.midi;
  if (heard === undefined) return;
  if (heard === session.lastHeard) {
    session.candidate = null;
    if (!session.ignoreHeldNote) paintHeardSound(reading);
    return;
  }
  if (!isChord && heard !== session.candidate) {
    session.candidate = heard;
    return;
  }
  session.lastHeard = heard;
  session.ignoreHeldNote = false;
  paintHeardSound(reading);
  const played = isChord ? heard : reading.note + reading.octave;
  const correct = heard === (isChord ? session.target : session.target.midi);
  if (!isChord) NotePractice.record(session,correct);
  NotePractice.signal(correct);
  if (correct) {
    markCorrect(session, "Сыграно " + played + ".");
    updateHeader(route());
    updateLiveTarget(session);
    session.nextTimer = setTimeout(() => showNextLiveTarget(session), liveSuccessMs);
  } else {
    if (!session.wrong) breakStreak();
    session.wrong = true;
    const text = isChord ? "Проверь аппликатуру и сыграй ещё раз."
      : pc(heard) === pc(session.target.midi) ? "Другая октава. Проверь струну."
      : heard < session.target.midi ? "Нужен звук выше." : "Нужен звук ниже.";
    session.feedback = {kind:"bad",text};
    document.getElementById("live-note-feedback").innerHTML = feedback(session.feedback);
  }
}

function paintHeardSound(reading) {
  const node = document.getElementById("live-note-heard");
  if (node) node.textContent = reading ? "Слышу " + (reading.chord ?? NotePractice.name(reading.midi,state.session?.target?.spelling) + reading.octave) : "";
}

function inputMode(current) {
  if (current.page === "audio-check" && inputCheck.test) return "input-"+inputCheck.test;
  if (current.page === "lab" && state.lab.tab === "tuning") return "note";
  if (current.page !== "play") return null;
  if (current.id === "live-note") return "note";
  if (current.id === "live-chord") return "chord";
  if (current.id === "read-score" && scorePractice.run) return "score";
  if (current.id === "changes" && changePractice.take?.listen) return "changes";
  return null;
}

function requireInput() {
  if (tuner.state.phase === "listening") return true;
  const toggle = document.getElementById("toggle-input");
  for (const panel of audioPopovers) panel.open = panel.contains(toggle);
  toggle.focus();
  toggle.scrollIntoView({block:"center"});
  if (tuner.state.phase !== "loading") toast("Сначала включи аудиовход в меню микрофона.");
  return false;
}

function stopInputExercises(message) {
  if (scorePractice.run) stopReadingPractice(message);
  if (changePractice.take?.listen) stopChanges(message);
  if (inputCheck.test) stopInputTest(message);
}

function syncAudioCapture() {
  const {phase, error, inputs, device, reading, finding, discoveryError} = tuner.state;
  const busy = phase === "loading" || phase === "listening";
  if (progress.audioDevice !== device) {
    progress.audioDevice = device;
    save();
  }
  const select = document.getElementById("audio-input");
  const popover = select.closest("details");
  popover.classList.toggle("capturing", phase === "listening");
  const toggle = document.getElementById("toggle-input");
  toggle.textContent = phase === "loading" ? "Отменить подключение" : busy ? "Выключить аудиовход" : "Включить аудиовход";
  toggle.classList.toggle("lime",!busy);
  toggle.classList.toggle("primary",busy);
  const title = "Источник аудио · " + (phase === "loading" ? "подключение" : busy ? "включён" : "выключен");
  const summary = popover.querySelector("summary");
  summary.title = title;
  summary.setAttribute("aria-label",title);
  document.getElementById("input-symbol").innerHTML = icon("mic",19);
  select.replaceChildren(new Option("Системный вход", ""));
  inputs.forEach((input, index) => select.add(new Option(input.label || "Аудиовход " + (index + 1), input.deviceId)));
  if (device && !inputs.some(input => input.deviceId === device)) select.add(new Option("Ранее выбранный вход", device));
  select.value = device;
  select.disabled = phase === "loading" || finding;
  const discover = popover.querySelector('[data-action="discover-inputs"]');
  discover.disabled = select.disabled;
  discover.textContent = "Обновить список";
  const menuStatus = document.getElementById("audio-input-status");
  menuStatus.textContent = error || discoveryError || (phase === "loading" ? "Ожидаю разрешение браузера…"
    : finding ? "Проверяю доступные входы…" : busy ? "Аудиовход включён для всей вкладки. При её скрытии он отключится."
    : "Включи вход один раз для всех тренировок. Браузер может запросить доступ к микрофону.");
  menuStatus.classList.toggle("has-error",!!(error || discoveryError));

  if (route().page === "audio-check") {
    syncInputCheck();
    return;
  }
  if (route().id === "read-score" && scorePractice.run && phase === "error") {
    stopReadingPractice(error);
    render();
    return;
  }
  if (isChangesPage()) {
    if (changePractice.phase === "playing" && changePractice.take?.listen && phase === "error") {
      stopChanges(error);
      render({preserve:true});
    }
    return;
  }
  const status = document.getElementById("tuner-status");
  if (!status) return;
  const practice = isLivePracticePage();
  const chordPractice = route().id === "live-chord";
  status.textContent = error || (phase === "loading" ? "Ожидаю доступ к аудиовходу…"
    : !busy ? "Для проверки включи аудиовход в меню микрофона в шапке."
    : chordPractice ? "Слушаю. Ударь по струнам и дай аккорду прозвучать."
    : practice ? "Слушаю. Сыграй одну струну." : "Аудиовход включён. Звук обрабатывается в браузере.");
  status.classList.toggle("has-error", phase === "error");
  for (const reference of main.querySelectorAll('[data-action="tune-all"],[data-action="tune-string"]')) {
    reference.disabled = busy;
    reference.title = busy ? "Выключи аудиовход в шапке, чтобы послушать эталон" : "";
  }
  if (practice) {
    const session = state.session;
    if (phase !== "listening" && session) {
      session.lastHeard = null;
      session.candidate = null;
      session.ignoreHeldNote = false;
    }
    paintHeardSound(session?.solved || session?.ignoreHeldNote || (!chordPractice && NotePractice.blocked()) ? null : reading);
  } else paintTunerPitch(reading);
}

const tuner = Tuner.create(syncAudioCapture, reading => {
  if (route().page === "audio-check") receiveInputTest(reading);
  else if (route().id === "read-score") receiveReadingAttack(reading);
  else if (isChangesPage()) receiveChangeAttack(reading);
  else {
    paintTunerPitch(reading);
    receivePracticePitch(reading);
  }
}, progress.audioDevice, paintInputLevel);

function syncMetronomeDock(page) {
  const dock = document.getElementById("metro-dock");
  dock.hidden = page === "metronome" || !metronome.active;
  document.getElementById("metro-dock-label").textContent = "Метроном · " + progress.bpm + " BPM";
}

const tickDisplay = { beat:-1, side:0 };
const metronome = createMetronome(() => progress, (beat, side) => {
  tickDisplay.beat = beat;
  tickDisplay.side = side;
  document.getElementById("metro-dock")?.classList.toggle("downbeat", beat === 0);
  const panel = document.getElementById("beat-display");
  if (!panel) return;
  for (const cell of panel.querySelectorAll("[data-beat]")) {
    cell.classList.toggle("current", Number(cell.dataset.beat) === beat);
  }
  panel.style.setProperty("--swing", beat < 0 ? "0deg" : side ? "31deg" : "-31deg");
});

function syncVolume() {
  const effective = progress.muted ? 0 : progress.volume;
  if (!effective) NotePractice.stopVoice();
  Music.setVolume(progress.volume, progress.muted);
  for (const input of document.querySelectorAll("[data-volume]")) {
    input.value = effective;
    input.setAttribute("aria-valuetext", effective + "%");
  }
  for (const value of document.querySelectorAll("[data-volume-label]")) value.textContent = effective + "%";
  document.getElementById("sound-symbol").innerHTML = icon(effective ? "sound" : "mute",19);
  const mute = document.getElementById("mute");
  mute.innerHTML = `${icon(effective ? "sound" : "mute",18)} Звук ${effective ? "вкл." : "выкл."}`;
  mute.setAttribute("aria-pressed", String(!effective));
}

function metronomePage() {
  const { bpm, beats, accent, division } = progress;
  const settingsButtons = (name, list, selected) => list.map(([value, title]) => btn(name,title,{
    value, cls:"segment",extra:`aria-pressed="${selected === value}"`,
  })).join("");
  const angle = tickDisplay.beat < 0 ? 0 : tickDisplay.side ? 31 : -31;
  return `<div class="inner-page metro-page">
    ${sectionHeading("Метроном","Разучи сложный такт медленно, затем прибавь темп. Один удар соответствует четверти.")}
    <div class="metro-layout">
      <section id="beat-display" class="beat-display" style="--swing:${angle}deg;--period:${60/bpm}s" aria-label="Пульс метронома">
        <div class="beat-top"><span>Пульс</span><span>${beats}/4</span></div>
        <div class="dial" aria-hidden="true">
          ${range(-5,5).map(i => `<i class="dial-tick" style="--angle:${i*8}deg;--length:${i%5===0 ? "12px" : "6px"}"></i>`).join("")}
          <i class="dial-needle"></i><i class="dial-hub"></i>
        </div>
        <div class="bpm-display"><strong data-bpm>${bpm}</strong><span>BPM</span></div>
        <div class="beat-row" aria-label="Доли такта">${range(0,beats-1).map(i => `<span data-beat="${i}" class="${i === 0 && accent ? "accent " : ""}${tickDisplay.beat === i ? "current" : ""}">${i+1}</span>`).join("")}</div>
      </section>
      <section class="panel metro-controls" aria-label="Настройки метронома">
        <div class="tempo-head"><label for="tempo">Темп</label><span><b data-bpm>${bpm}</b> уд/мин</span></div>
        <div class="tempo-adjust">
          ${btn("tempo-step","−",{value:-1,cls:"square",extra:'aria-label="Уменьшить темп"'})}
          <input id="tempo" type="range" min="30" max="240" step="1" value="${bpm}">
          ${btn("tempo-step","+",{value:1,cls:"square",extra:'aria-label="Увеличить темп"'})}
        </div>
        <div class="setting"><h2 id="meter-label">Размер</h2><div class="segmented" role="group" aria-labelledby="meter-label">${settingsButtons("meter", [2,3,4,5].map(n=>[n,n+"/4"]),beats)}</div></div>
        <div class="setting"><h2 id="division-label">Деление доли</h2><div class="segmented" role="group" aria-labelledby="division-label">${settingsButtons("division",[[1,"Четверти"],[2,"Восьмые"],[3,"Триоли"]],division)}</div></div>
        <label class="accent-control"><input id="accent" type="checkbox" ${accent ? "checked" : ""}> Акцент на первой доле</label>
        <label class="volume-line" for="metro-volume">Общая громкость <output data-volume-label for="metro-volume"></output></label>
        <input id="metro-volume" data-volume type="range" min="0" max="100" step="1">
        <div class="actions transport">${btn("transport",metronome.active ? "Остановить" : "Запустить",{cls:"button primary",symbol:metronome.active ? "stop" : "play"})}${btn("tap","Настучать темп",{cls:"button subtle"})}</div>
        <p class="tap-note" id="tap-note" role="status">Нажми «Настучать темп» несколько раз в ритме песни.</p>
      </section>
    </div></div>`;
}

function setTempo(value) {
  progress.bpm = Math.max(30, Math.min(240, Math.round(value)));
  document.getElementById("tempo").value = progress.bpm;
  document.getElementById("beat-display").style.setProperty("--period", (60 / progress.bpm) + "s");
  for (const node of main.querySelectorAll("[data-bpm]")) node.textContent = progress.bpm;
  save();
}

function startMetronome() {
  metronome.start().catch(() => {
    toast("Браузер не смог запустить метроном. Попробуй ещё раз.");
    render({preserve:true});
  });
}

function progressPage() {
  const bests = ChordChanges.presets.filter(([id]) => progress.changeBests[id]);
  return `<div class="inner-page">
    ${sectionHeading("Твой прогресс","Здесь сохраняются результаты прохождения в этом браузере.")}
    <div class="stat-grid">
      <article class="panel stat"><span class="tile-icon green">${icon("star",22)}</span><strong>${progress.xp}</strong><h2>Очки опыта</h2></article>
      <article class="panel stat"><span class="tile-icon peach">${icon("flame",22)}</span><strong>${progress.best}</strong><h2>Лучшая серия</h2><p>Верных ответов подряд</p></article>
      <article class="panel stat"><span class="tile-icon lilac">${icon("check",22)}</span><strong>${progress.solved}</strong><h2>Решено заданий</h2></article>
    </div>
    ${bests.length ? `<section class="panel progress-module changes-progress"><h2>Смена аккордов</h2>
      <p>Лучший темп, в котором все четыре такта сыграны вовремя.</p>
      ${bests.map(([id,set]) => `<a href="#play/changes/${id}"><span>${set.chords.join(" · ")}</span><b>${progress.changeBests[id]} уд/мин</b></a>`).join("")}</section>` : ""}
    <div class="progress-courses">
      ${[
        ["Основной маршрут",coreModules,progress.completed,"lesson"],
        ["Дополнительные темы",extraModules,progress.completed,"lesson"],
        ["Чтение с нотного стана",ReadingCourse.lessons,progress.readingCompleted,"reading"],
      ].map(([title,group,completed,href]) => `<section class="panel progress-module"><h2>${title}</h2>
        ${courseMeter(completedIn(group,completed),group.length,"тем")}
        ${group.map(module => `<a href="#${href}/${module.id}"><span>${module.title}</span><span>${completed.includes(module.id) ? "Пройдено" : "Открыть"}</span></a>`).join("")}</section>`).join("")}
    </div>
  </div>`;
}

function fretPitch(value) {
  return Guitar.pitch(value);
}
function reward() {
  progress.xp += 10;
  progress.solved++;
  progress.streak++;
  progress.best = Math.max(progress.streak,progress.best);
  save();
}
function breakStreak() {
  progress.streak = 0;
  save();
}
function markCorrect(session, message) {
  session.solved = true;
  session.correct++;
  if (!session.wrong) session.clean++;
  session.feedback = {kind:"good", text:`Верно! ${message} +10 XP`};
  reward();
}

function review(session) {
  if (session.solved || session.done) return;
  const task = session.tasks[session.index];
  const selected = session.selected;
  const pitches = task.type === "scale" || task.type === "chord" ? selected.map(Guitar.pitch) : [];
  const wrongNote = task.type === "staff-fret" ? task.answer.findIndex((note,i) => !selected[i] || Guitar.pitch(selected[i]) !== note || (task.allowed && !task.allowed.includes(selected[i]))) : -1;
  let correct;
  if (task.type === "staff-fret") correct = wrongNote === -1;
  else if (task.type === "staff-stack") correct = selected.length === task.answer.length && new Set(selected.map(position => position.split(":")[0])).size === selected.length && selected.map(Guitar.pitch).sort((a,b)=>a-b).every((pitch,i)=>pitch === [...task.answer].sort((a,b)=>a-b)[i]);
  else if (task.type === "chord") correct = selected.length === 3 && sameClasses(pitches,task.answer);
  else if (task.type === "scale") correct = selected.length === task.answer.length && pc(pitches[0]) === pc(task.root) && pitches.every((note,i) => note - pitches[0] === task.answer[i] - task.root);
  else if (task.type === "shape") correct = task.positions ? selected.length === task.positions.length && task.positions.every(position => selected.includes(position)) : Guitar.matches(selected,task.shape);
  else if (task.type === "fret") correct = selected.length > 0 && Number(selected[0].split(":")[0]) === task.string && pc(fretPitch(selected[0])) === pc(task.pitch);
  else correct = selected[0] === task.answer;
  if (correct) {
    markCorrect(session, task.explanation);
    if (task.type === "shape") runSound((task.positions ?? Guitar.positions(task.shape)).map(Guitar.pitch),true,0.035,true);
    else if (task.type === "staff-stack") runSound(selected.map(Guitar.pitch),false,undefined,true);
  } else {
    const message = task.type === "staff-fret" ? "Проверь ноту № "+(wrongNote+1)+" и её октаву. Если нужно, убери последние введённые ноты." : task.type === "scale" ? "Проверь порядок нот и начни с указанной тоники." : task.type === "chord" ? "Этот набор нот пока не образует нужное трезвучие." : "Пока неверно. Попробуй ещё раз или открой подсказку.";
    session.feedback = { kind:"bad", text:message };
    session.wrong = true;
    breakStreak();
  }
}
function advance(session) {
  if (!session.solved || session.done) return;
  if (session.index === session.tasks.length - 1) {
    session.done = true;
    const key = session.lesson === "reading" ? "readingCompleted" : "completed";
    if (session.lesson && !progress[key].includes(session.id)) {
      progress[key] = [...progress[key],session.id];
      save();
    }
    return;
  }
  Object.assign(session,{index:session.index+1,selected:[],feedback:null,hint:false,solved:false,wrong:false});
}
function selectNote(selection, note, max, ordered) {
  if (ordered) return selection.length < max ? [...selection,note] : selection;
  if (selection.includes(note)) return selection.filter(pitch => pitch !== note);
  return selection.length < max ? [...selection,note] : selection;
}

document.addEventListener("click", event => {
  const button = event.target.closest("button[data-action]");
  if (!button || button.disabled) return;
  const { action, value } = button.dataset;
  const number = Number(value);
  const current = route();
  const session = state.session;
  const lab = state.lab;
  const home = state.home;
  if (action.startsWith("note-") && (current.id === "live-note" || action === "note-signals")) return NotePractice.handle(session,action,value);
  if (action === "do") {
    progress.mode = progress.mode === "movable" ? "fixed" : "movable";
    save();
    say(progress.mode === "movable" ? "Относительное До" : "Фиксированное До");
  } else if (action === "mute") {
    if (progress.muted || !progress.volume) {
      progress.muted = false;
      if (!progress.volume) progress.volume = defaults.volume;
    } else {
      progress.muted = true;
      stopLessonPlayback();
      silence();
    }
    save();
  } else if (action === "tempo-step") {
    setTempo(progress.bpm + number);
    return;
  } else if (action === "lesson-tempo") {
    if (metronome.active) metronome.stop();
    else {
      stopLessonPlayback();
      silence();
      Object.assign(progress,{bpm:number,beats:4,division:1});
      save();
      startMetronome();
    }
  } else if (action === "transport") {
    if (metronome.active) metronome.stop();
    else startMetronome();
    if (button.id === "metro-dock-stop") {
      render({preserve:true});
      document.querySelector('[data-nav="metronome"]').focus({preventScroll:true});
      return;
    }
  } else if (action === "meter" || action === "division") {
    const field = action === "meter" ? "beats" : "division";
    if (progress[field] === number) return;
    progress[field] = number;
    if (metronome.active) startMetronome();
    save();
  } else if (action === "changes-start" || action === "changes-rehearse") {
    void startChanges(action === "changes-start");
    return;
  } else if (action === "changes-stop") {
    stopChanges();
    renderChangesControls();
    return;
  } else if (action === "changes-pair") {
    const chords = changesChords();
    if (number < 1 || number >= chords.length) return;
    Object.assign(changePractice,{pair:[chords[number-1],chords[number]],report:null});
    renderChangesControls();
    return;
  } else if (action === "changes-back" || action === "changes-faster") {
    if (action === "changes-back") changePractice.pair = null;
    else changePractice.bpm = Math.min(ChordChanges.maxTempo,changePractice.bpm + 5);
    changePractice.report = null;
    renderChangesControls();
    return;
  } else if (action === "changes-example") {
    metronome.stop();
    syncMetronomeDock(current.page);
    runSound(changesChords().map(name => Guitar.positions(name).map(Guitar.pitch)),true,ChordChanges.beats * 60 / changePractice.bpm);
    return;
  } else if (action === "tap") {
    const bpm = metronome.tap(performance.now());
    if (bpm !== null) setTempo(bpm);
    document.getElementById("tap-note").textContent = bpm === null ? "Нажми ещё раз в том же ритме." : "Темп по нажатиям — " + progress.bpm + " уд/мин.";
    return;
  } else if (action === "quick-note") {
    runSound([Guitar.pitch(value)],false,undefined,true);
    const next = Guitar.selectString(home.selected,value);
    Object.assign(home,{selected:next,feedback:null,solved:false});
  } else if (action === "quick-reset") {
    Object.assign(home,{selected:[],feedback:null,solved:false});
  } else if (action === "quick-check") {
    if (Guitar.matches(home.selected,"Em")) {
      const first = !progress.quickEarned;
      progress.quickEarned = true;
      home.solved = true;
      home.feedback = {kind:"good",text:"Верно! Шесть струн дают ноты E, G и B." + (first ? " +10 XP" : "")};
      runSound(Guitar.positions("Em").map(Guitar.pitch),true,0.035,true);
      if (first) reward();
    } else {
      home.feedback = {kind:"bad",text:"На пятой и четвёртой струнах нужен второй лад. Остальные струны открыты."};
      breakStreak();
    }
  } else if (action === "score-demo" || action === "score-guide") {
    const lesson = ReadingCourse.byId[current.id];
    void startReadingScore(lesson,session.scoreOptions,action === "score-guide");
    return;
  } else if (action === "sample") {
    const sample = byId[current.id].sample;
    if (sample.columns) void playLessonExample(sample,session.sampleOptions);
    else if (sample.shape) runSound(sample.notes,true,0.035,true);
    else if (sample.groups) runSound(sample.groups,true);
    else runSound(sample.notes,!sample.stacked);
    return;
  } else if (action === "stop-sample") {
    stopLessonPlayback();
    return;
  } else if (action === "check-input-note" || action === "check-input-chord" || action === "input-calibrate") {
    void startInputTest(action === "check-input-chord" ? "chord" : "note",action === "input-calibrate");
    return;
  } else if (action === "check-input-stop") {
    stopInputTest();
  } else if (action === "input-apply") {
    if (inputCheck.proposal === null) return;
    saveInputOffset(inputCheck.proposal);
    Object.assign(inputCheck,{proposal:null,message:"",timingMessage:""});
  } else if (action === "reading-select" || action === "reading-new-page") {
    prepareReadingPractice(action === "reading-new-page" ? "fresh" : value);
    location.hash = "#play/read-score";
    if (current.id === "read-score") render();
    return;
  } else if (action === "reading-new") {
    renewReadingPhrase();
  } else if (action === "reading-listen") {
    const source=practiceSource();
    void startReadingScore({...source,sample:practicePiece(),parts:undefined},{bpm:scorePractice.bpm,part:0,loop:false},false);
    return;
  } else if (action === "reading-mastered" && current.page === "reading" && current.id) {
    progress.readingPlayed = progress.readingPlayed.includes(current.id) ? progress.readingPlayed.filter(id=>id!==current.id) : [...progress.readingPlayed,current.id];
    save();
  } else if (action === "reading-untimed" || action === "reading-timed") {
    void startReadingPractice(action === "reading-timed");
    return;
  } else if (action === "reading-stop") {
    stopReadingPractice();
  } else if (action === "reading-repeat") {
    stopLessonPlayback();
    Object.assign(scorePractice,{part:number,report:null,message:""});
    render();
    main.querySelector('[data-action="reading-timed"]')?.focus({preventScroll:true});
    return;
  } else if (action === "discover-inputs") {
    void tuner.discover();
    return;
  } else if (action === "toggle-input") {
    if (["loading","listening"].includes(tuner.state.phase)) {
      NotePractice.stopVoice();
      stopInputExercises("Проверка остановлена. Аудиовход выключен в шапке.");
      tuner.stop();
      render({preserve:true});
    } else {
      if (isLivePracticePage() || inputMode(current) === "note") {
        metronome.stop();
        syncMetronomeDock(current.page);
        silence();
      }
      void tuner.start(tuner.state.device,inputMode(current)).then(() => {
        if (tuner.state.phase === "listening" && current.id === "live-note" && session === state.session) NotePractice.prompt(session);
      });
    }
    return;
  } else if (action === "tune-all" || action === "shape-play") {
    if (action === "tune-all") runSound([...openStrings].reverse(),true,1);
    else runSound(Guitar.positions(lab.shape).map(Guitar.pitch),true,0.035,true);
    return;
  } else if (action === "tune-string" || action === "shape-note") {
    lab.selected = action === "tune-string" ? number : value;
    silence();
    runSound([action === "tune-string" ? number : Guitar.pitch(value)],false,undefined,true);
  } else if (action === "instrument") {
    lab.instrument = value;
    lab.selected = null;
  } else if (action === "lab-play" || action === "lab-arp") {
    const root = 60 + lab.root;
    const scaleTab = lab.tab === "scale";
    if (scaleTab) {
      const up = ascendingScale(root,lab.kind);
      const down = [...up].reverse();
      const notes = lab.direction === "down" ? down : lab.direction === "both" ? up.concat(down.slice(1)) : up;
      runSound(notes,true,60 / progress.bpm, false);
    } else runSound(chordNotes(root,lab.chord),action === "lab-arp");
    return;
  } else if (action === "lab-key" || action === "lab-fret") {
    lab.selected = action === "lab-fret" ? value : number;
    runSound([action === "lab-fret" ? fretPitch(value) : number],false,undefined,action === "lab-fret");
  } else if (session && !isLivePractice(session.id)) {
    const task = session.tasks[session.index];
    if (action === "listen") {
      runSound(task.audio,true);
      return;
    }
    if (action === "answer-fret") {
      runSound([Guitar.pitch(value)],false,undefined,true);
      if (task.type === "shape" || task.type === "staff-stack") session.selected = Guitar.selectString(session.selected,value);
      else if (["chord","scale","staff-fret"].includes(task.type)) {
        session.selected = selectNote(session.selected,value,task.answer.length,task.type !== "chord");
      } else session.selected = [value];
      session.feedback = null;
    } else if (action === "choose") {
      session.selected = [number];
      session.feedback = null;
    } else if (action === "clear") {
      session.selected = task.type === "scale" || task.type === "staff-fret" ? session.selected.slice(0,-1) : [];
      session.feedback = null;
    } else if (action === "hint") session.hint = !session.hint;
    else if (action === "check") review(session);
    else if (action === "next") advance(session);
    else if (action === "restart") {
      if (session.lesson) state.lessonSessions.delete(session.id);
      state.session = null;
    }
  }
  render({preserve:true});
  if (action === "check" && session?.solved) main.querySelector('[data-action="next"]')?.focus({preventScroll:true});
  if (action === "next" || action === "restart") {
    const heading = main.querySelector(".exercise h2,.result h2");
    heading?.setAttribute("tabindex","-1");
    heading?.focus();
  }
});

document.addEventListener("input", event => {
  if (event.target.matches("[data-volume]")) {
    progress.volume = Number(event.target.value);
    progress.muted = false;
    if (!progress.volume) stopLessonPlayback();
    syncVolume();
    save();
  } else if (event.target.id === "score-bpm") {
    stopLessonPlayback();
    state.session.scoreOptions.bpm = Number(event.target.value);
    document.getElementById("score-bpm-value").textContent = event.target.value + " уд/мин";
  } else if (event.target.id === "changes-tempo") {
    changePractice.bpm = Number(event.target.value);
    document.getElementById("changes-bpm").textContent = changePractice.bpm + " уд/мин";
  } else if (event.target.id === "tempo") setTempo(Number(event.target.value));
});
document.addEventListener("change", event => {
  if (event.target.id === "audio-input") {
    const device = event.target.value;
    stopInputExercises("Аудиовход изменён. Запусти проверку снова.");
    if (route().page === "audio-check") stopInputTest("",false);
    tuner.setMode(inputMode(route()));
    tuner.select(device);
    render({preserve:true});
    return;
  }
  if (event.target.id === "manual-offset") {
    if (!inputCheck.calibration && event.target.value !== "" && event.target.checkValidity()) {
      saveInputOffset(Number(event.target.value));
      Object.assign(inputCheck,{proposal:null,message:"",timingMessage:""});
    } else toast("Введи целое число от −250 до +350 мс.");
    render();
    document.getElementById("manual-offset")?.focus({preventScroll:true});
    return;
  }
  if (["reading-play-source","reading-play-level","reading-play-key","reading-play-voice"].includes(event.target.id)) {
    if(scorePractice.run) return;
    if(event.target.id === "reading-play-source") prepareReadingPractice(event.target.value);
    else {
      const field=event.target.id.slice("reading-play-".length);
      scorePractice[field]=event.target.value;
      Object.assign(scorePractice,{part:0,report:null,message:""});
      if(field !== "voice") renewReadingPhrase();
    }
    stopLessonPlayback(); render(); document.getElementById(event.target.id)?.focus({preventScroll:true});
    return;
  }
  if (event.target.id === "reading-play-part" || event.target.id === "reading-play-bpm") {
    if (scorePractice.run) return;
    const field = event.target.id === "reading-play-part" ? "part" : "bpm";
    stopLessonPlayback();
    Object.assign(scorePractice,{[field]:Number(event.target.value),report:null,message:""});
    render();
    document.getElementById(event.target.id)?.focus({preventScroll:true});
    return;
  }
  if (event.target.id === "score-part" || event.target.id === "score-loop") {
    stopLessonPlayback();
    const options = state.session.scoreOptions;
    if (event.target.id === "score-part") options.part = Number(event.target.value);
    else options.loop = event.target.checked;
    return;
  }
  if (event.target.id === "changes-set") {
    const preset = event.target.value;
    if (!Object.hasOwn(ChordChanges.sets,preset)) return;
    if (route().preset === preset) {
      setChangePreset(preset);
      renderChangesControls();
    } else location.hash = "play/changes/" + preset;
    return;
  }
  if (event.target.id === "changes-auto") {
    progress.changeAutoTempo = event.target.checked;
    save();
    return;
  }
  if (event.target.matches("[data-example-option]")) {
    stopLessonPlayback();
    state.session.sampleOptions[event.target.dataset.exampleOption] = event.target.type === "checkbox" ? event.target.checked : Number(event.target.value);
    return;
  }
  if (event.target.id === "accent") {
    progress.accent = event.target.checked;
    document.querySelector('[data-beat="0"]')?.classList.toggle("accent", progress.accent);
    save();
    return;
  }
  const input = event.target;
  const lab = state.lab;
  if (input.id === "guitar-shape") lab.shape = input.value;
  else if (input.id === "scale-direction") {
    lab.direction = input.value;
    silence();
    return;
  }
  else if (input.id === "lab-root") lab.root = Number(input.value);
  else if (input.id === "lab-kind") lab[lab.tab === "scale" ? "kind" : "chord"] = input.value;
  else return;
  lab.selected = null;
  silence();
  render();
  document.getElementById(input.id)?.focus({preventScroll:true});
});
window.addEventListener("hashchange", () => {
  if (location.hash === "#main") {
    main.focus({preventScroll:true});
    return;
  }
  const current = route();
  NotePractice.stopVoice();
  stopLessonPlayback();
  stopChanges();
  stopReadingPractice();
  stopInputTest("",false);
  if (current.page === "play" && current.id === "changes" && current.preset !== changePractice.preset) setChangePreset(current.preset);
  if (isLivePracticePage() && tuner.state.phase === "listening") metronome.stop();
  if (isLivePracticePage() && state.session?.id === current.id) {
    Object.assign(state.session,{lastHeard:null,candidate:null,ignoreHeldNote:false});
  }
  if (current.page === "lab") {
    state.lab.tab = current.id ?? "scale";
    state.lab.selected = null;
  }
  silence();
  for (const panel of audioPopovers) panel.open = false;
  render({focus:true});
  if (current.id === "live-note" && tuner.state.phase === "listening") NotePractice.prompt(state.session);
});
window.addEventListener("pagehide", () => {
  NotePractice.stopVoice();
  stopLessonPlayback(); stopChanges(); stopReadingPractice(); stopInputTest("",false);
  tuner.stop(); metronome.leave(); silence();
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) return;
  NotePractice.stopVoice();
  stopLessonPlayback();
  if (changePractice.phase !== "idle" || scorePractice.run || inputCheck.test) {
    const message = "Проверка остановлена при переключении вкладки.";
    stopChanges(message);
    stopReadingPractice(message);
    if (inputCheck.test) stopInputTest(message);
    render();
  }
  if (["listening","loading"].includes(tuner.state.phase)) tuner.stop();
});
window.addEventListener("pageshow", event => { if (event.persisted) render(); });
const audioPopovers = document.querySelectorAll("[data-header-popover]");
document.querySelector(".input-settings").addEventListener("toggle", event => {
  if (event.currentTarget.open) void tuner.discover();
});
document.addEventListener("pointerdown", event => {
  for (const panel of audioPopovers) if (panel.open && !panel.contains(event.target)) panel.open = false;
});
document.addEventListener("keydown", event => {
  if (event.key !== "Escape") return;
  for (const panel of audioPopovers) {
    if (!panel.open) continue;
    panel.open = false;
    panel.querySelector("summary").focus();
  }
});
document.querySelector(".skip").addEventListener("click", event => {
  event.preventDefault();
  main.focus();
});
if (isChangesPage()) setChangePreset(route().preset);
state.lab.tab = route().page === "lab" ? route().id ?? "scale" : "scale";
render();
