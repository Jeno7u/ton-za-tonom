"use strict";

const changePractice = {
  preset:"pop", bpm:ChordChanges.defaultTempo, pair:null, phase:"idle", bar:-1, beat:-1, report:null, message:"",
};
const changeLabels = {hit:"Вовремя",early:"Рано",late:"Поздно",wrong:"Другой аккорд",missing:"Аккорд не распознан"};

function changesChords() {
  const {pair,preset} = changePractice;
  return pair ? [...pair,...pair] : ChordChanges.sets[preset].chords;
}

function changesPage() {
  const drill = changePractice;
  const {bpm, pair, phase, message, report} = drill;
  const busy = phase !== "idle";
  const chords = changesChords();
  const best = progress.changeBests[drill.preset];
  return `<section class="panel changes" aria-label="Тренировка смен аккордов">
    <div class="changes-settings">
      <label for="changes-set">Последовательность
        <select id="changes-set" ${busy ? "disabled" : ""}>${pair ? '<option value="" selected disabled>Повтор перехода</option>' : ""}
          ${optionList(ChordChanges.presets.map(([id,set]) => [id,set.title]),pair ? "" : drill.preset)}</select>
      </label>
      <label for="changes-tempo">Темп · <output id="changes-bpm" for="changes-tempo">${bpm} уд/мин</output>
        <input id="changes-tempo" type="range" min="${ChordChanges.minTempo}" max="${ChordChanges.maxTempo}" step="1" value="${bpm}" ${busy ? "disabled" : ""}>
      </label>
    </div>
    <div class="changes-stage">
      <p id="changes-cue">${changesCue()}</p>
      <div class="changes-beats" aria-hidden="true">${range(0,3).map(beat => `<span data-change-beat="${beat}" class="${beat === drill.beat ? "active" : ""}">${beat+1}</span>`).join("")}</div>
      <ol class="changes-bars" aria-label="Четыре такта">${chords.map((name,index) => `
        <li data-change-bar="${index}" ${index === drill.bar ? 'aria-current="step"' : ""}><small>Такт ${index+1}</small><strong>${name}</strong></li>`).join("")}</ol>
    </div>
    <p class="changes-how">После четырёх щелчков отсчёта играй по одному удару на первую долю каждого такта. Считай до четырёх, пока готовишь следующую аппликатуру.</p>
    <div class="actions">${busy ? btn("changes-stop","Остановить",{cls:"button primary",symbol:"stop"}) :
      btn("changes-start","Играть с проверкой",{cls:"button lime",symbol:"mic"}) + btn("changes-rehearse","Репетиция без проверки",{cls:"button subtle"}) +
      (pair ? btn("changes-back","Вся последовательность",{cls:"button subtle"}) : "")}</div>
    ${!busy ? `<p>${link("audio-check","Проверить аудиовход и поправку времени","breadcrumb")}${inputOffset() ? " · "+formatOffset(inputOffset()) : ""}</p>` : ""}
    ${!busy ? `<div class="changes-options">${btn("changes-example","Послушать круг",{cls:"button subtle",symbol:"sound"})}
      <label><input id="changes-auto" type="checkbox" ${progress.changeAutoTempo ? "checked" : ""}> Прибавлять 5 уд/мин после чистого раунда</label></div>` : ""}
    <p id="changes-status" class="tuner-status${message ? " has-error" : ""}" role="status">${message ||
      (phase === "opening" ? "Ожидаю доступ к аудиовходу…" : busy ? "" : "Для проверки подойдёт чистый звук. Если используешь микрофон, слушай щелчки в наушниках.")}</p>
    ${!busy && !pair && best ? `<p class="changes-best">Лучший темп с результатом 4 из 4 · <b>${best} уд/мин</b></p>` : ""}
    ${!busy ? `<details class="chord-help"><summary>Аппликатуры этой последовательности</summary><div class="changes-grips">${[...new Set(chords)].map(name => `<section><h3>${name}</h3>${chordHint(name)}</section>`).join("")}</div></details>` : ""}
    ${report ? changesReport(chords,report) : ""}
  </section>`;
}

function changesCue() {
  const {phase,bar,beat} = changePractice;
  if (phase !== "playing") return "Один аккорд на такт";
  if (bar < 0) return beat < 0 ? "Приготовься" : "Отсчёт · " + (beat+1);
  return bar >= changesChords().length ? "Раунд завершён" : "Такт " + (bar+1) + " из " + changesChords().length;
}

function changesReport(chords,{results,bpm,raised}) {
  const hits = results.filter(result => result.kind === "hit").length;
  return `<section class="changes-report" aria-labelledby="changes-result">
    <h2 tabindex="-1" id="changes-result">Вовремя · ${hits} из ${results.length}</h2><p>${bpm} уд/мин. Время удара оценивается по сигналу аудиовхода.</p>
    ${raised ? `<p>Следующий раунд · ${raised} уд/мин</p>` : ""}
    <ol class="changes-results">${results.map((result,index) => {
      const ms = Math.round(Math.abs(result.offset) * 20) * 50;
      const title = result.kind === "wrong" ? "Слышу " + result.chord : changeLabels[result.kind];
      return `<li><div><b>Такт ${index+1} · ${chords[index]}</b><span class="change-result ${result.kind}">${title}${result.kind === "early" || result.kind === "late" ? " примерно на " + ms + " мс" : ""}</span></div>
        ${index > 0 && result.kind !== "hit" && chords[index-1] !== chords[index] ? btn("changes-pair","Повторить "+chords[index-1]+" → "+chords[index],{value:index,cls:"button subtle"}) : ""}</li>`;
    }).join("")}</ol>
    ${!raised && hits === results.length && bpm + 5 <= ChordChanges.maxTempo ? btn("changes-faster","Прибавить 5 уд/мин",{cls:"button primary"}) : ""}
  </section>`;
}

function paintChangeBeat(beat, bar) {
  Object.assign(changePractice,{beat,bar});
  const cue = document.getElementById("changes-cue");
  if (cue) cue.textContent = changesCue();
  for (const node of main.querySelectorAll("[data-change-beat]")) node.classList.toggle("active",Number(node.dataset.changeBeat) === beat);
  for (const node of main.querySelectorAll("[data-change-bar]")) {
    if (Number(node.dataset.changeBar) === bar) node.setAttribute("aria-current","step");
    else node.removeAttribute("aria-current");
  }
}

const changesClock = createMetronome(() => ({beats:ChordChanges.beats,division:1,bpm:changePractice.bpm,accent:true}), (beat,_side,index) => {
  if (changePractice.phase === "playing" && beat >= 0) paintChangeBeat(beat,Math.floor(index / ChordChanges.beats)-1);
});

function renderChangesControls() {
  render({preserve:true});
  main.querySelector('[data-action="changes-start"]')?.focus({preventScroll:true});
}

function setChangePreset(preset) {
  Object.assign(changePractice,{preset,pair:null,report:null,message:""});
}

function stopChanges(message = "") {
  const drill = changePractice;
  if (drill.phase === "idle") return;
  Object.assign(drill,{phase:"idle",take:null,bar:-1,beat:-1,message});
  changesClock.stop();
  if (tuner.state.mode === "changes" && ["loading","listening"].includes(tuner.state.phase)) tuner.stop();
}

async function startChanges(listen) {
  const drill = changePractice;
  if (drill.phase !== "idle" || tuner.state.finding) return;
  metronome.stop();
  silence();
  const chords = changesChords();
  const take = {listen,attacks:[],start:Infinity,correction:inputOffset()/1000};
  Object.assign(drill,{take,phase:listen ? "opening" : "playing",report:null,message:""});
  render();
  if (listen) {
    await tuner.start(tuner.state.device,"changes");
    if (drill.take !== take) return;
    if (tuner.state.phase !== "listening") {
      stopChanges(tuner.state.error);
      render({preserve:true});
      return;
    }
  }
  drill.phase = "playing";
  render();
  main.querySelector('[data-action="changes-stop"]')?.focus({preventScroll:true});
  try {
    const start = await changesClock.start({
      steps:ChordChanges.beats * (chords.length+1),tail:listen ? ChordChanges.tail : 0,
      complete() {
        if (drill.take !== take) return;
        const bpm = drill.bpm;
        if (listen) {
          const results = ChordChanges.score(chords,take.attacks,take.start,bpm);
          const perfect = results.every(result => result.kind === "hit");
          const raised = perfect && progress.changeAutoTempo && bpm + 5 <= ChordChanges.maxTempo ? bpm + 5 : null;
          drill.report = {results,bpm,raised};
          if (raised) drill.bpm = raised;
          if (!drill.pair && perfect && bpm > (progress.changeBests[drill.preset] ?? 0)) {
            progress.changeBests[drill.preset] = bpm;
            save();
          }
        }
        stopChanges();
        render();
        (document.getElementById("changes-result") || main.querySelector('[data-action="changes-rehearse"]'))?.focus({preventScroll:true});
        if (!listen) say("Репетиция завершена");
      },
    });
    if (drill.take === take) take.start = start + ChordChanges.beats * 60 / drill.bpm;
  } catch {
    if (drill.take !== take) return;
    stopChanges("Не удалось запустить метроном. Попробуй ещё раз.");
    render({preserve:true});
  }
}

function receiveChangeAttack(reading) {
  const {take,phase} = changePractice;
  if (phase !== "playing" || !take?.listen || !reading?.chord || !Number.isFinite(reading.time)) return;
  const time = reading.time-take.correction;
  if (time >= take.start - 0.45) take.attacks.push({...reading,time});
}
