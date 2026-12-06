"use strict";

const scorePractice = {run:null,part:0,bpm:55,report:null,message:""};

function practicePiece() {
  const {sample} = ReadingCourse.byId["first-piece"];
  return {...sample,bars:scorePractice.part ? [sample.bars[scorePractice.part-1]] : sample.bars.slice(0,2)};
}

function scoreTake(piece,attacks,start,beat,correction) {
  const entries = Staff.timeline(piece).filter(event => event.pitch !== null && !event.tiedFrom);
  const hits = attacks.map(attack => ({...attack,at:(attack.time-start-correction)/beat}));
  const tolerance = Math.min(0.16,beat*0.23);
  return entries.map((event,index) => {
    const before = entries[index-1], after = entries[index+1];
    const left = before ? (before.at+event.at)/2 : event.at-0.45;
    const right = after ? (event.at+after.at)/2 : event.at+event.beats;
    const nearby = hits.filter(attack => attack.at >= left && attack.at < right)
      .sort((a,b) => Math.abs(a.at-event.at) - Math.abs(b.at-event.at));
    const correct = nearby.find(attack => attack.midi === event.pitch);
    if (!correct) return {event,kind:nearby.length ? "wrong" : "missing",heard:nearby[0]};
    const offset = (correct.at-event.at)*beat;
    return {event,kind:Math.abs(offset) <= tolerance ? "hit" : offset < 0 ? "early" : "late",offset};
  });
}

function readingPlayPage() {
  const {run,part,bpm,report,message} = scorePractice;
  const piece = practicePiece();
  const correction = inputOffset();
  return `<div class="inner-page">
    <a class="breadcrumb" href="#reading/first-piece">Урок «Первая пьеса по нотам»</a>
    ${sectionHeading("Читай и играй","Сыграй фрагмент «Дороги домой» на гитаре. Сайт проверит высоту каждой ноты.")}
    <section class="panel score-example" aria-label="Игра по нотному стану">
      <h2>${part ? "Такт "+part : "Такты 1–2"}</h2>
      ${Staff.render(piece,{player:true})}
      <p id="reading-play-status" class="score-status" role="status">${message || run?.status || "Играй по одной струне за раз. Строй гитары — стандартный."}</p>
      ${run ? `<div>${btn("reading-stop","Остановить",{cls:"button primary",symbol:"stop"})}</div>` : `
        <div class="score-settings">
          <label for="reading-play-part">Фрагмент<select id="reading-play-part">${optionList([[0,"Такты 1–2"],[1,"Такт 1"],[2,"Такт 2"]],part)}</select></label>
          <label for="reading-play-bpm">Темп<select id="reading-play-bpm">${optionList([45,50,55,60,65,70].map(tempo => [tempo,tempo+" уд/мин"]),bpm)}</select></label>
        </div>
        <div class="actions">
          ${btn("reading-untimed","Играть без отсчёта",{cls:"button lime",symbol:"mic"})}
          ${btn("reading-timed","Играть под метроном",{cls:"button primary",symbol:"play"})}
          ${link("audio-check","Проверить аудиовход","button subtle")}
        </div>
        <p>Без отсчёта следующая нота появится после верной. В режиме с метрономом сначала прозвучат четыре щелчка. ${correction ? "Поправка времени · "+formatOffset(correction)+"." : ""}</p>
        <details class="tab-key"><summary>Подсказка по струнам и ладам</summary><ol class="score-positions">${piece.bars.map((bar,i) =>
          `<li><b>Такт ${part || i+1}</b>${Staff.timeline({...piece,bars:[bar]}).map(note => note.school+" · "+Staff.positionText(note.pitch)).join(" / ")}</li>`).join("")}</ol></details>
      `}
    </section>
    ${report ? readingTakeReport(report,part) : ""}
  </div>`;
}

function readingTakeReport(report,part) {
  if (report.kind === "free") return `<section class="panel result"><h2 id="reading-result" tabindex="-1">${report.correct} из ${report.correct} нот сыграны</h2>
    <p>${report.mistakes ? "Ошибочных ударов · "+report.mistakes+"." : "Все ноты получились с первого раза."}</p>
    <div class="actions">${btn("reading-timed","Попробовать под метроном",{cls:"button primary",symbol:"play"})}</div>
  </section>`;
  const hits = report.notes.filter(result => result.kind === "hit").length;
  return `<section class="panel changes-report">
    <h2 id="reading-result" tabindex="-1">${hits} из ${report.notes.length} нот сыграны вовремя</h2>
    <p>${report.bpm} уд/мин. Верная высота · ${report.notes.filter(result => !["wrong","missing"].includes(result.kind)).length} из ${report.notes.length}.</p>
    <ol class="changes-results">${[...new Set(report.notes.map(result => result.event.measure))].map(bar => {
      const notes = report.notes.filter(result => result.event.measure === bar);
      const number = part || bar+1;
      return `<li class="reading-bar-result">
        <b>Такт ${number} · ${notes.filter(result => result.kind === "hit").length}/${notes.length} вовремя</b>
        ${btn("reading-repeat","Повторить такт "+number,{cls:"button subtle",value:number})}
        <ol>${notes.map(result => `<li>${result.event.school} · <span class="change-result ${result.kind}">${noteResultText(result)}</span></li>`).join("")}</ol>
      </li>`;
    }).join("")}</ol>
  </section>`;
}

function noteResultText(result) {
  if (result.kind === "hit") return "вовремя";
  if (result.kind === "wrong") return "услышал "+result.heard.note+result.heard.octave;
  if (result.kind === "missing") return "звук не распознан";
  const milliseconds = Math.round(Math.abs(result.offset)*20)*50;
  return (result.kind === "early" ? "раньше" : "позже")+" примерно на "+milliseconds+" мс";
}

function paintReadingPractice(event,status) {
  const run = scorePractice.run;
  if (!run) return;
  if (run.status === status && run.highlight === (event?.index ?? -1)) return;
  run.status = status;
  run.highlight = event ? event.index : -1;
  syncReadingPractice();
}

function syncReadingPractice() {
  const run = scorePractice.run;
  if (!run) return;
  const label = document.getElementById("reading-play-status");
  if (!label) return;
  if (label.textContent !== run.status) label.textContent = run.status;
  for (const note of main.querySelectorAll("[data-score-event]")) {
    note.classList.toggle("staff-playing",Number(note.dataset.scoreEvent) === run.highlight);
  }
}

function stopReadingPractice(message = "") {
  const run = scorePractice.run;
  if (!run) return;
  Object.assign(scorePractice,{run:null,message});
  cancelAnimationFrame(run.frame);
  if (run.timed) silence();
  if (tuner.state.mode === "score" && ["loading","listening"].includes(tuner.state.phase)) tuner.stop();
}

function finishReadingPractice(report) {
  scorePractice.report = report;
  stopReadingPractice();
  render();
  document.getElementById("reading-result")?.focus({preventScroll:true});
}

async function startReadingPractice(timed) {
  if (scorePractice.run) return;
  if (tuner.state.finding) {
    toast("Дождись завершения поиска аудиовходов.");
    return;
  }
  if (timed && (progress.muted || !progress.volume)) {
    toast("Включи звук, чтобы услышать отсчёт.");
    return;
  }
  metronome.stop();
  stopLessonPlayback();
  silence();
  const piece = practicePiece();
  const entries = Staff.timeline(piece);
  const targets = entries.filter(event => event.pitch !== null && !event.tiedFrom);
  const run = {timed,targets,note:0,mistakes:0,attacks:[],status:"Ожидаю доступ к аудиовходу…",highlight:-1,ready:false};
  Object.assign(scorePractice,{run,report:null,message:""});
  render();
  main.querySelector('[data-action="reading-stop"]')?.focus({preventScroll:true});
  await tuner.start(tuner.state.device,"score");
  if (scorePractice.run !== run) return;
  if (tuner.state.phase !== "listening") {
    stopReadingPractice(tuner.state.error);
    render();
    return;
  }
  if (!timed) {
    run.ready = true;
    paintReadingPractice(targets[0],"Сыграй выделенную ноту · 1 из "+targets.length);
    return;
  }
  try {
    const beat = 60/scorePractice.bpm;
    const {duration} = Staff.schedule(piece,beat);
    const ticket = await Music.playScore([],{beat,meter:piece.meter,duration,guide:true,countIn:true});
    if (scorePractice.run !== run) return;
    if (!ticket) throw new Error("Playback unavailable");
    const {context,start,origin} = ticket;
    const correction = inputOffset()/1000;
    run.ready = true;
    function frame() {
      if (scorePractice.run !== run) return;
      const elapsed = context.currentTime-start;
      if (elapsed >= duration+0.55) {
        finishReadingPractice({notes:scoreTake(piece,run.attacks,start,beat,correction),bpm:scorePractice.bpm});
        return;
      }
      if (elapsed < 0) paintReadingPractice(null,"Отсчёт · "+Math.min(piece.meter,Math.max(1,Math.floor((context.currentTime-origin)/beat)+1)));
      else if (elapsed < duration) {
        const event = entries.findLast(entry => entry.at*beat <= elapsed);
        paintReadingPractice(event,"Такт "+(scorePractice.part || event.measure+1)+" · доля "+(Math.floor(elapsed/beat)%piece.meter+1));
      } else paintReadingPractice(null,"Проверяю фрагмент…");
      run.frame = requestAnimationFrame(frame);
    }
    frame();
  } catch {
    if (scorePractice.run !== run) return;
    stopReadingPractice("Не удалось запустить метроном. Попробуй ещё раз.");
    render();
  }
}

function receiveReadingAttack(reading) {
  const run = scorePractice.run;
  if (!run?.ready || !reading || !Number.isInteger(reading.midi)) return;
  if (run.timed) {
    if (run.attacks.length < 250) run.attacks.push(reading);
    return;
  }
  const expected = run.targets[run.note];
  if (reading.midi !== expected.pitch) {
    run.mistakes++;
    const octave = Music.pc(reading.midi) === Music.pc(expected.pitch) ? " Проверь октаву." : " Попробуй ещё раз.";
    paintReadingPractice(expected,"Слышу "+reading.note+reading.octave+"."+octave);
    return;
  }
  run.note++;
  if (run.note === run.targets.length) {
    finishReadingPractice({kind:"free",correct:run.note,mistakes:run.mistakes});
    return;
  }
  paintReadingPractice(run.targets[run.note],"Верно. Следующая нота · "+(run.note+1)+" из "+run.targets.length);
}
