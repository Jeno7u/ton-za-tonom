"use strict";

const NotePractice = (() => {
  const strings = [1,2,3,4,5,6];
  const ordinals = ["первой","второй","третьей","четвёртой","пятой","шестой"];

  const allFrets = Array.from({length:25},(_,n) => n);
  const alphabet = {A:"эй",B:"би",C:"си",D:"ди",E:"и",F:"эф",G:"джи"};
  function savedFrets(data) {
    const chosen = allFrets.filter(f => Array.isArray(data?.frets) && data.frets.includes(f));
    if (chosen.length) return chosen;
    // Keep selections made with the old range presets.
    const [low,high] = typeof data?.range === "string" ? data.range.split("-").map(Number) : [];
    if (allFrets.includes(low) && allFrets.includes(high) && low<=high) return allFrets.slice(low,high+1);
    return allFrets.slice(0,12);
  }

  // Sounding octaves, as in the tuner. Guitar staff notation is an octave higher.
  const octaveNumber = midi => Math.floor(midi/12)-1;
  const octaveNames = {
    2:["Большая","большой"],3:["Малая","малой"],4:["Первая","первой"],
    5:["Вторая","второй"],6:["Третья","третьей"],
  };
  const position = t => t.string+":"+t.fret;

  function settings(data) {
    const stats = {};
    for (const string of strings) for (let fret=0; fret<=24; fret++) {
      const id = position({string,fret});
      const item = data?.stats?.[id];
      if (item && [item.total,item.clean,item.review].every(n => Number.isSafeInteger(n) && n>=0)
        && item.clean<=item.total && item.total>0 && item.review<=2) {
        stats[id] = {total:item.total,clean:item.clean,review:item.review};
      }
    }
    const chosen = strings.filter(n => Array.isArray(data?.strings) && data.strings.includes(n));
    const options = {
      strings:chosen.length ? chosen : [...strings],
      format:data?.format === "names" ? "names" : "letters",
      spelling:["flat","mixed"].includes(data?.spelling) ? data.spelling : "sharp",
      voice:data?.voice === true,
      natural:data?.natural === true,
      frets:savedFrets(data),
      signals:data?.signals !== false,
      adaptive:data?.adaptive !== false,
      stats,
    };
    if (options.natural && !targets(options).length) options.natural = false;
    return options;
  }

  const flatLetters = ["C","D♭","D","E♭","E","F","G♭","G","A♭","A","B♭","B"];
  function promptSpelling() {
    const {spelling} = progress.notePractice;
    return spelling === "mixed" ? random(["sharp","flat"]) : spelling;
  }
  function name(midi, spelling = progress.notePractice.spelling) {
    const letter = spelling === "flat" ? flatLetters[pc(midi)] : Tuner.nameOf(midi);
    return progress.notePractice.format === "letters" ? letter : notation(midi,{names:{[pc(midi)]:letter}}).syllable;
  }
  function mapName(midi) {
    const first = name(midi);
    if (progress.notePractice.spelling !== "mixed" || !first.includes("♯")) return first;
    return first+"<br>"+name(midi,"flat");
  }

  function included(midi, options = progress.notePractice) {
    return !options.natural || !Tuner.nameOf(midi).includes("♯");
  }
  function targets(options = progress.notePractice) {
    return options.strings.flatMap(string => options.frets.map(fret =>
      ({string,fret,midi:Music.openStrings[string-1]+fret}))).filter(t => included(t.midi,options));
  }
  function fretList(values) {
    const parts = [];
    for (let i=0;i<values.length;i++) {
      const first = values[i];
      while (values[i+1] === values[i]+1) i++;
      parts.push(first === values[i] ? String(first) : first+"–"+values[i]);
    }
    return parts.join(", ");
  }
  // With the same note in two octaves, specify the part of the neck to use.
  function zone(target) {
    const {frets} = progress.notePractice;
    const duplicate = frets.some(f => f!==target.fret && (f-target.fret)%12===0);
    if (!duplicate) return {display:fretList(frets),speech:""};
    const start = 12*Math.floor(target.fret/12);
    const section = frets.filter(f => f>=start && f<start+12);
    const display = fretList(section);
    if (section.length === 1) {
      return {display,speech:target.fret ? ", "+target.fret+"-й лад" : ""};
    }
    return {display,speech:start ? ", с двенадцатого по двадцать третий лад" : ", ниже двенадцатого лада"};
  }
  function next(previous) {
    const {stats,adaptive} = progress.notePractice;
    const pool = targets();
    const others = pool.filter(t => t.midi !== previous?.midi);
    const choices = others.length ? others : pool;
    const review = choices.filter(t => stats[position(t)]?.review);
    const target = random(adaptive && review.length && Math.random()<.5 ? review : choices);
    return {...target,spelling:promptSpelling()};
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
      const cells = progress.notePractice.frets.map(fret => {
        const midi = openStrings[string-1]+fret;
        if (!included(midi)) return '<td class="excluded">·</td>';
        const item = stats[position({string,fret})];
        const status = !item ? "new" : item.review ? "repeat" : "known";
        const detail = item ? item.clean+" из "+item.total+" с первой попытки" : "Ещё не играли";
        return `<td class="${status}" title="${detail}"><b>${mapName(midi)}</b><small>${item ? item.clean+"/"+item.total : "—"}</small></td>`;
      }).join("");
      return `<tr><th scope="row">${string}</th>${cells}</tr>`;
    }).join("");
    return `<p>Разобрано позиций · ${entries.length} из ${pool.length}${total ? " &nbsp; Сразу верно · "+clean+" из "+total : ""}</p>
      <div class="fret-scroll"><table class="note-map" aria-label="Результаты по струнам и ладам">
        <tbody>${rows}</tbody>
        <tfoot><tr><th>Лад</th>${progress.notePractice.frets.map(fret => `<th scope="col">${fret}</th>`).join("")}</tr></tfoot>
      </table></div>
      <div class="note-key"><span>Ещё не играли</span><span class="known">Сыграно</span><span class="repeat">Повторить · ${weak}</span></div>
      <p>Под каждой нотой — число верных ответов с первой попытки и общее число заданий. Ошибка, подсказка или пропуск отправляют позицию на повторение. Сыграй её дважды подряд с первой попытки, чтобы закрепить.</p>`;
  }

  const fretName = fret => fret ? fret + "-й лад" : "Открытая струна";
  function spoken(target) {
    const written = name(target.midi,target.spelling);
    const reading = progress.notePractice.format === "letters" ? alphabet[written[0]]+written.slice(1) : written.toLowerCase();
    const note = reading.replace("♯"," диез").replace("♭"," бемоль");
    const octave = octaveNames[octaveNumber(target.midi)][1];
    const area = zone(target);
    const string = ordinals[target.string-1];
    const location = area.display === "0" ? "открытой "+string+" струне" : string+" струне"+area.speech;
    return "Сыграй "+note+" "+octave+" октавы на "+location+".";
  }

  // A cancelled utterance may still deliver its end/error callback.
  let utterance = null, timeout, quietUntil = 0;
  function blocked() {
    return !!utterance || Date.now() < quietUntil;
  }
  function signal(correct) {
    if (!progress.notePractice.signals || progress.muted || !progress.volume) return;
    // Do not score a sound coming back through speakers and the detector's history.
    quietUntil = Date.now()+440;
    Music.answerSignal(correct);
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
    const area = zone(target).display;
    const octave = octaveNumber(target.midi);
    const cue = area === "0" ? "Открытая струна" : /^\d+$/.test(area) ? fretName(Number(area)) : "Лады "+area;
    return `<div class="live-note-target note-stage${solved ? " solved" : ""}">
      <p id="live-note-cue">${solved ? "Верно! · " + fretName(target.fret) : hint ? fretName(target.fret) : cue}</p>
      <div class="note-identity"><h2 id="exercise-title">${name(target.midi,target.spelling)}<span class="note-octave">${octave}</span></h2>
        <p>${octaveNames[octave][0]} октава</p></div>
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
          <span>Лады</span>
          <details class="fret-picker" id="fret-picker">
            <summary aria-label="Выбрать лады, сейчас ${fretList(options.frets)}"><span>${fretList(options.frets)}</span></summary>
            <div class="fret-menu">
              <div class="note-score">${btn("note-frets-all","Выбрать все",{cls:"note-link"})}${btn("note-frets-clear","Снять все",{cls:"note-link"})}</div>
              <div class="fret-options" role="group" aria-label="Выбери лады">
                ${allFrets.map(f=>`<label><input type="checkbox" value="${f}" aria-label="${f ? "Лад "+f : "Открытая струна"}" ${options.frets.includes(f) ? "checked" : ""}><span>${f}</span></label>`).join("")}
              </div>
              <p>0 — открытая струна. Можно выбрать любые лады.</p>
              <div class="actions">${btn("note-frets-apply","Применить",{cls:"button lime"})}${btn("note-frets-cancel","Отмена",{cls:"note-link"})}</div>
            </div>
          </details>
        </div>
        <div>
          <div class="note-score"><h2>Знаки</h2>${choice("natural","natural","Без знаков",options.natural,"note-link")}</div>
          <div class="segmented note-spelling" role="group" aria-label="Знаки альтерации">
            ${choice("spelling","sharp","♯ Диезы",!options.natural && options.spelling==="sharp")}
            ${choice("spelling","flat","♭ Бемоли",!options.natural && options.spelling==="flat")}
            ${choice("spelling","mixed","Случайно",!options.natural && options.spelling==="mixed")}
          </div>
        </div>
        <div>${btn("note-voice","Озвучивать задания",{symbol:"sound",cls:"note-switch",extra:`role="switch" aria-checked="${options.voice}"`})}
          <p>Голос читает буквы по-английски, названия нот — по-русски.</p></div>
        ${btn("note-signals","Звуки ответа",{cls:"note-switch",extra:`role="switch" aria-checked="${options.signals}"`})}
      </section>
    </div>
    <section class="panel note-results">
      <div class="note-score"><h2>Карта грифа</h2>
        ${btn("note-adaptive","Чаще давать трудные ноты",{cls:"note-switch",extra:`role="switch" aria-checked="${options.adaptive}"`})}</div>
      <details id="note-details" ${session.mapOpen ? "open" : ""}><summary>Результаты по струнам и ладам</summary>
        <div data-note-map>${session.mapOpen ? results() : ""}</div></details>
    </section>
    <p class="note-limit">Октава указана по звучанию, как в тюнере. На 12-м ладу нота на октаву выше открытой струны. Аудиовход проверяет ноту и октаву в стандартном строе. Если один и тот же звук можно взять на разных струнах, следи за выбором струны сам.</p>`;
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
    if (action === "note-format") {
      if (value === options.format) return;
      options.format = value;
      prompt(session);
    } else if (action === "note-spelling") {
      if (!options.natural && options.spelling === value) return;
      options.natural = false;
      options.spelling = value;
      session.target.spelling = promptSpelling();
      prompt(session);
    } else if (action === "note-signals") options.signals = !options.signals;
    else if (action === "note-adaptive") options.adaptive = !options.adaptive;
    else if (action === "note-voice") {
      options.voice = !options.voice;
      if (options.voice) speak(session);
      else stopVoice();
    } else {
      const changed = {...options};
      if (action.startsWith("note-frets-")) {
        const picker = document.getElementById("fret-picker");
        const inputs = [...picker.querySelectorAll("input")];
        if (action === "note-frets-cancel") {
          picker.open = false;
          picker.querySelector("summary").focus({preventScroll:true});
          return;
        }
        if (action !== "note-frets-apply") {
          for (const input of inputs) input.checked = action === "note-frets-all";
          return;
        }
        changed.frets = inputs.filter(input => input.checked).map(input => Number(input.value));
        if (!changed.frets.length) return toast("Выбери хотя бы один лад или открытую струну.");
      } else if (action === "note-natural") changed.natural = !options.natural;
      else if (action === "note-all") changed.strings = [...strings];
      else if (action === "note-string") {
        const n = Number(value);
        if (options.strings.includes(n) && options.strings.length === 1) return toast("Оставь хотя бы одну струну.");
        changed.strings = strings.filter(s => options.strings.includes(s) !== (s === n));
      }
      if (!targets(changed).length) return toast("Нет нот без знаков. Измени лады или выбери диезы и бемоли.");
      const priorPrompt = spoken(session.target);
      Object.assign(options,changed);
      const t = session.target;
      if (!options.strings.includes(t.string) || !options.frets.includes(t.fret) || !included(t.midi)) {
        showNextLiveTarget(session,true);
      } else if (priorPrompt !== spoken(t)) prompt(session);
    }
    save();
    render({preserve:true});
    if (action === "note-frets-apply") main.querySelector("#fret-picker summary").focus({preventScroll:true});
  }
  document.addEventListener("pointerdown",event => {
    const picker = document.getElementById("fret-picker");
    if (picker?.open && !picker.contains(event.target)) picker.open = false;
  });
  document.addEventListener("keydown",event => {
    const picker = document.getElementById("fret-picker");
    if (event.key === "Escape" && picker?.open) {
      picker.open = false;
      picker.querySelector("summary").focus({preventScroll:true});
    }
  });
  document.addEventListener("toggle",event => {
    const details = event.target;
    if (details.id === "fret-picker" && details.open && details.isConnected) {
      details.querySelector(".fret-menu").scrollIntoView({block:"nearest"});
      for (const input of details.querySelectorAll("input")) input.checked = progress.notePractice.frets.includes(Number(input.value));
    }
    if (details.id !== "note-details" || !details.isConnected || state.session?.id !== "live-note") return;
    state.session.mapOpen = details.open;
    if (details.open) details.querySelector("[data-note-map]").innerHTML = results();
  },true);
  return {settings,next,targets,record,name,spoken,signal,view,update,handle,prompt,blocked,stopVoice};
})();
