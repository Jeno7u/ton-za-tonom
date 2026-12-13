"use strict";

const NotePractice = (() => {
  const strings = [1,2,3,4,5,6];
  const ordinals = ["первой","второй","третьей","четвёртой","пятой","шестой"];

  // No range spans a full octave: a name and a string identify exactly one fret.
  const ranges = [[0,0],[0,3],[0,5],[0,11],[1,12],[5,8],[5,11],[7,12],[12,17],[12,19],[12,23]];
  const position = t => t.string+":"+t.fret;

  function settings(data) {
    const stats = {};
    for (const string of strings) for (let fret=0; fret<=23; fret++) {
      const id = position({string,fret});
      const item = data?.stats?.[id];
      if (item && [item.total,item.clean,item.review].every(n => Number.isSafeInteger(n) && n>=0)
        && item.clean<=item.total && item.total>0 && item.review<=2) {
        stats[id] = {total:item.total,clean:item.clean,review:item.review};
      }
    }
    const chosen = strings.filter(n => Array.isArray(data?.strings) && data.strings.includes(n));
    return {
      strings:chosen.length ? chosen : [...strings],
      format:data?.format === "names" ? "names" : "letters",
      voice:data?.voice === true,
      natural:data?.natural === true,
      range:ranges.some(pair => pair.join("-") === data?.range) ? data.range : "0-11",
      adaptive:data?.adaptive !== false,
      stats,
    };
  }

  function name(midi, format = progress.notePractice.format) {
    const letter = Tuner.nameOf(midi);
    return format === "letters" ? letter : notation(midi,{names:{[pc(midi)]:letter}}).syllable;
  }

  function frets() {
    const [low,high] = progress.notePractice.range.split("-").map(Number);
    return range(low,high);
  }
  function included(midi) {
    return !progress.notePractice.natural || !Tuner.nameOf(midi).includes("♯");
  }
  function targets() {
    return progress.notePractice.strings.flatMap(string => frets().map(fret =>
      ({string,fret,midi:openStrings[string-1]+fret}))).filter(t => included(t.midi));
  }
  function next(previous) {
    const {stats,adaptive} = progress.notePractice;
    const pool = targets();
    const others = pool.filter(t => t.midi !== previous?.midi);
    const choices = others.length ? others : pool;
    const review = choices.filter(t => stats[position(t)]?.review);
    if (adaptive && review.length && Math.random()<.5) return random(review);
    return random(choices);
  }

  // One observation per prompt, even if a wrong note rings for several seconds.
  function record(session,clean) {
    if (session.recorded) return;
    session.recorded = true;
    const stats = progress.notePractice.stats;
    const id = position(session.target);
    const item = stats[id] ??= {total:0,clean:0,review:0};
    item.total++;
    if (clean) item.clean++;
    item.review = clean ? Math.max(0,item.review-1) : 2;
    save();
    const map = main.querySelector("[data-note-map]");
    if (map && document.getElementById("note-details").open) {
      const offset = map.querySelector(".fret-scroll").scrollLeft;
      map.innerHTML = results();
      map.querySelector(".fret-scroll").scrollLeft = offset;
    }
  }

  function results() {
    const {stats} = progress.notePractice;
    const pool = targets();
    const entries = pool.map(t => stats[position(t)]).filter(Boolean);
    const weak = entries.filter(item => item.review).length;
    const clean = entries.reduce((sum,item) => sum+item.clean,0);
    const total = entries.reduce((sum,item) => sum+item.total,0);
    const rows = progress.notePractice.strings.map(string => {
      const cells = frets().map(fret => {
        const midi = openStrings[string-1]+fret;
        if (!included(midi)) return '<td class="excluded">·</td>';
        const item = stats[position({string,fret})];
        const status = !item ? "new" : item.review ? "repeat" : "known";
        const detail = item ? item.clean+" из "+item.total+" с первой попытки" : "Ещё не играли";
        return `<td class="${status}" title="${detail}"><b>${name(midi)}</b><small>${item ? item.clean+"/"+item.total : "—"}</small></td>`;
      }).join("");
      return `<tr><th scope="row">${string}</th>${cells}</tr>`;
    }).join("");
    return `<p>Разобрано позиций · ${entries.length} из ${pool.length}${total ? " &nbsp; Сразу верно · "+clean+" из "+total : ""}</p>
      <div class="fret-scroll"><table class="note-map" aria-label="Результаты по струнам и ладам">
        <tbody>${rows}</tbody>
        <tfoot><tr><th>Лад</th>${frets().map(fret => `<th scope="col">${fret}</th>`).join("")}</tr></tfoot>
      </table></div>
      <div class="note-key"><span>Ещё не играли</span><span class="known">Сыграно</span><span class="repeat">Повторить · ${weak}</span></div>
      <p>Под каждой нотой — число верных ответов с первой попытки и общее число заданий. Ошибка, подсказка или пропуск отправляют позицию на повторение. Сыграй её дважды подряд с первой попытки, чтобы закрепить.</p>`;
  }

  const fretName = fret => fret ? fret + "-й лад" : "Открытая струна";
  const spoken = target => "Сыграй " + name(target.midi,"names").replace("♯"," диез").toLowerCase()
    + " на " + ordinals[target.string-1] + " струне.";

  // A cancelled utterance may still deliver its end/error callback.
  let utterance = null, timeout, quietUntil = 0;
  function blocked() {
    return !!utterance || Date.now() < quietUntil;
  }
  function stopVoice() {
    if (!utterance) return;
    utterance = null;
    clearTimeout(timeout);
    quietUntil = Date.now()+280;
    window.speechSynthesis?.cancel();
  }
  function speak(session) {
    if (session?.id !== "live-note" || session.solved || document.hidden || route().id !== "live-note") return;
    stopVoice();
    if (progress.muted || !progress.volume) return toast("Включи звук в шапке сайта, чтобы услышать задание.");
    const synth = window.speechSynthesis;
    const unavailable = () => toast("Русская озвучка недоступна. Проверь голоса устройства или открой сайт в другом браузере.");
    if (!synth || !window.SpeechSynthesisUtterance) return unavailable();
    const line = new window.SpeechSynthesisUtterance(spoken(session.target));
    const voices = synth.getVoices().filter(v => /^ru(-|_|$)/i.test(v.lang));
    if (voices.length) line.voice = voices.find(v => v.localService) || voices[0];
    line.lang = "ru-RU";
    line.volume = progress.volume/100;
    line.rate = 0.96;
    session.candidate = null;
    paintHeardSound(null);
    utterance = line;
    function finish(failed) {
      if (utterance !== line) return;
      clearTimeout(timeout);
      utterance = null;
      quietUntil = Date.now()+280;
      if (failed) unavailable();
    }
    line.onend = () => finish(false);
    line.onerror = () => finish(true);
    timeout = setTimeout(() => {
      if (utterance === line) { stopVoice(); unavailable(); }
    },8000);
    try { synth.speak(line); } catch { finish(true); }
  }
  function prompt(session) {
    if (progress.notePractice.voice) speak(session);
  }

  function targetView(session) {
    const {target,solved,hint} = session;
    const area = progress.notePractice.range;
    return `<div class="live-note-target note-stage${solved ? " solved" : ""}">
      <p id="live-note-cue">${solved ? "Верно! · " + fretName(target.fret) : hint ? fretName(target.fret) : area === "0-0" ? "Открытая струна" : "Лады " + area.replace("-","–")}</p>
      <h2 id="exercise-title">${name(target.midi)}</h2>
      <div class="note-string-display"><div class="note-lines" aria-hidden="true">${strings.map(n =>
        `<i style="height:${n*.55+.6}px" class="${n===target.string ? "lit" : ""}"></i>`).join("")}</div>
        <strong>${target.string}-я струна</strong></div>
    </div>`;
  }
  function choice(action,value,label,selected,cls="segment") {
    return btn("note-"+action,label,{value,cls,extra:`aria-pressed="${selected}"`});
  }
  function view(session) {
    const options = progress.notePractice;
    return `<div class="note-layout">
      <section class="panel exercise live-note note-play" aria-label="Задание">
        <div class="note-score"><p class="eyebrow" id="live-note-count">Верных ответов · ${session.correct}</p>
          ${btn("note-repeat","Повторить",{symbol:"sound",cls:"note-link",extra:'aria-label="Повторить задание голосом"'+(session.solved ? " disabled" : "")})}</div>
        <div data-note-target aria-live="polite" aria-atomic="true">${targetView(session)}</div>
        <div class="note-response"><p id="live-note-heard" class="live-note-heard"></p>
          <div id="live-note-feedback">${session.solved ? "" : feedback(session.feedback)}</div></div>
        <div class="actions">
          ${btn("toggle-tuner","Включить аудиовход",{cls:"button lime",extra:'id="toggle-tuner"'})}
          ${btn("note-hint",session.hint ? "Скрыть лад" : "Показать лад",{cls:"button subtle",extra:session.solved ? "disabled" : ""})}
          ${btn("note-skip","Пропустить",{cls:"note-link",extra:session.solved ? "disabled" : ""})}
        </div>
        <p id="tuner-status" class="tuner-status" role="status"></p>
      </section>
      <section class="panel note-settings" aria-label="Настройки тренировки">
        <div><h2>Названия нот</h2>
          <div class="segmented" role="group" aria-label="Названия нот">
          ${choice("format","letters","C D E",options.format==="letters")}
          ${choice("format","names","До Ре Ми",options.format==="names")}</div></div>
        <div><div class="note-score"><h2>Струны</h2>${btn("note-all","Выбрать все",{cls:"note-link"})}</div>
          <div class="note-strings" role="group" aria-label="Струны для игры">${strings.map(n =>
            choice("string",n,`<b>${n}</b><span>${name(openStrings[n-1])}</span>`,options.strings.includes(n),"note-string")).join("")}</div>
          <p>От тонкой первой до толстой шестой.</p></div>
        <div class="note-extra">
          <label for="note-range">Лады</label>
          <select id="note-range">${ranges.map(pair => `<option value="${pair.join("-")}" ${pair.join("-")===options.range ? "selected" : ""}>${pair[1] ? pair.join("–") : "Открытые"}</option>`).join("")}</select>
          ${btn("note-natural","Без диезов",{cls:"note-switch",extra:`role="switch" aria-checked="${options.natural}"`})}
        </div>
        <div>${btn("note-voice","Озвучивать задания",{symbol:"sound",cls:"note-switch",extra:`role="switch" aria-checked="${options.voice}"`})}
          <p>Голос назовёт ноту и струну по-русски.</p></div>
      </section>
    </div>
    <section class="panel note-results">
      <div class="note-score"><h2>Карта грифа</h2>
        ${btn("note-adaptive","Чаще давать трудные ноты",{cls:"note-switch",extra:`role="switch" aria-checked="${options.adaptive}"`})}</div>
      <details id="note-details" ${session.mapOpen ? "open" : ""}><summary>Результаты по струнам и ладам</summary>
        <div data-note-map>${session.mapOpen ? results() : ""}</div></details>
    </section>
    <p class="note-limit">Стандартный строй. Аудиовход проверяет ноту и октаву. Если один и тот же звук можно взять на разных струнах, следи за выбором струны сам.</p>`;
  }
  function update(session) {
    const stage = main.querySelector("[data-note-target]");
    if (!stage) return;
    stage.innerHTML = targetView(session);
    document.getElementById("live-note-count").textContent = "Верных ответов · " + session.correct;
    document.getElementById("live-note-feedback").innerHTML = "";
    for (const action of ["hint","repeat","skip"]) {
      const button = main.querySelector('[data-action="note-'+action+'"]');
      button.disabled = session.solved;
      if (action === "hint") button.textContent = session.hint ? "Скрыть лад" : "Показать лад";
    }
    paintHeardSound(null);
  }
  function handle(session,action,value) {
    const options = progress.notePractice;
    if (action === "note-repeat") return speak(session);
    if (action === "note-hint") {
      session.hint = !session.hint;
      if (session.hint) record(session,false);
      main.querySelector("[data-note-target]").innerHTML = targetView(session);
      main.querySelector('[data-action="note-hint"]').textContent = session.hint ? "Скрыть лад" : "Показать лад";
      return;
    }
    if (action === "note-skip") {
      record(session,false);
      return showNextLiveTarget(session,true);
    }
    if (action === "note-format") options.format = value;
    else if (action === "note-adaptive") options.adaptive = !options.adaptive;
    else if (action === "note-voice") {
      options.voice = !options.voice;
      if (options.voice) speak(session);
      else stopVoice();
    } else {
      if (action === "note-range") options.range = value;
      else if (action === "note-natural") options.natural = !options.natural;
      else if (action === "note-all") options.strings = [...strings];
      else if (action === "note-string") {
        const n = Number(value);
        if (options.strings.includes(n) && options.strings.length === 1) return toast("Оставь хотя бы одну струну.");
        options.strings = strings.filter(s => options.strings.includes(s) !== (s === n));
      }
      const t = session.target;
      if (!options.strings.includes(t.string) || !frets().includes(t.fret) || !included(t.midi)) {
        showNextLiveTarget(session,true);
      }
    }
    save();
    render({preserve:true});
    if (action === "note-range") document.getElementById("note-range").focus({preventScroll:true});
  }
  document.addEventListener("toggle",event => {
    const details = event.target;
    if (details.id !== "note-details" || !details.isConnected || state.session?.id !== "live-note") return;
    state.session.mapOpen = details.open;
    if (details.open) details.querySelector("[data-note-map]").innerHTML = results();
  },true);
  return {settings,next,targets,record,name,spoken,view,update,handle,prompt,blocked,stopVoice};
})();
