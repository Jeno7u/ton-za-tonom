"use strict";

const minInputOffset = -250;
const maxInputOffset = 350;
const inputCheck = {test:null,calibration:null,proposal:null,message:"",heard:"",timingMessage:""};

function inputOffset() {
  const device = tuner.state.device;
  const entry = progress.inputOffsets.find(item => item.device === device);
  return entry?.offset ?? 0;
}

function formatOffset(offset) {
  return (offset > 0 ? "+" : offset < 0 ? "−" : "")+Math.abs(offset)+" мс";
}

function saveInputOffset(value) {
  const device = tuner.state.device;
  progress.inputOffsets = progress.inputOffsets.filter(item => item.device !== device);
  if (value) progress.inputOffsets.push({device,offset:value});
  save();
}

function audioCheckPage() {
  const {test,calibration,proposal,message,heard} = inputCheck;
  const {phase,device,inputs} = tuner.state;
  const source = inputs.find(input => input.deviceId === device)?.label || (device ? "Выбранный аудиовход" : "Системный вход");
  return `<div class="inner-page">
    <a class="breadcrumb" href="#practice">Все тренировки</a>
    ${sectionHeading("Проверка аудиовхода","Перед тренировкой проверь, какой звук получает браузер, и при необходимости настрой поправку времени.")}
    <section class="panel audio-check" aria-labelledby="input-test-heading">
      <h2 id="input-test-heading">Сигнал гитары</h2>
      <p>Источник · ${attr(source)}. Чтобы сменить его, открой меню с микрофоном в шапке.</p>
      <div class="actions">
        ${btn("check-input-note","Проверить ноту",{cls:"button lime",symbol:"mic",extra:calibration ? "disabled" : ""})}
        ${btn("check-input-chord","Проверить аккорд",{cls:"button primary",extra:calibration ? "disabled" : ""})}
        ${btn("check-input-stop","Остановить",{cls:"button subtle",extra:test || calibration ? "" : "disabled"})}
      </div>
      <p id="input-test-status" role="status">${phase === "loading" && test ? "Ожидаю доступ к аудиовходу…" : message || (test === "chord" ? "Сыграй открытый Em, C или G." : test ? "Сыграй одну струну." : "Выбери проверку и сыграй на чистом звуке.")}</p>
      <label class="guitar-input-meter" for="guitar-input-meter">Уровень
        <meter id="guitar-input-meter" min="-60" max="0" low="-36" high="-3" optimum="-12" value="-60"></meter>
        <span id="guitar-input-db">—</span>
      </label>
      <p id="input-test-heard">${heard}</p>
    </section>
    <section class="panel audio-check" aria-labelledby="input-timing-heading">
      <h2 id="input-timing-heading">Поправка времени</h2>
      <p>После четырёх щелчков отсчёта сыграй восемь ударов по открытой третьей струне (Соль), по одному на каждый щелчок. По этим ударам сайт оценит поправку для выбранного входа. Для микрофона используй наушники, чтобы щелчки не попадали во вход.</p>
      <div class="actions">${btn("input-calibrate","Начать пробные удары",{cls:"button primary",symbol:"play",extra:calibration ? "disabled" : ""})}</div>
      <p id="calibration-status" role="status">${calibration?.status || (proposal !== null ? "Оценка по пробным ударам · "+formatOffset(proposal) : "Поправка для текущего входа · "+formatOffset(inputOffset()))}</p>
      ${inputCheck.timingMessage ? `<p>${inputCheck.timingMessage}</p>` : ""}
      ${proposal !== null ? `<div>${btn("input-apply","Сохранить поправку",{cls:"button lime"})}</div>` : ""}
      <label for="manual-offset">Вручную, мс
        <input id="manual-offset" type="number" min="${minInputOffset}" max="${maxInputOffset}" step="1" value="${inputOffset()}" ${calibration ? "disabled" : ""}>
      </label>
      <p>Положительная поправка сдвигает услышанный удар раньше. Поправка применяется к игре по нотам и к смене аккордов под метроном.</p>
    </section>
  </div>`;
}

function calibrationOffset(attacks,start,beat,target) {
  const offsets = [];
  for (let i=0;i<8;i++) {
    const expected = start+i*beat;
    const window = attacks.filter(event => event.midi === target && Math.abs(event.time-expected) <= 0.39)
      .sort((a,b) => Math.abs(a.time-expected)-Math.abs(b.time-expected));
    if (window.length) offsets.push((window[0].time-expected)*1000);
  }
  if (offsets.length < 5) return null;
  offsets.sort((a,b) => a-b);
  const mid = Math.floor(offsets.length/2);
  const center = offsets.length%2 ? offsets[mid] : (offsets[mid-1]+offsets[mid])/2;
  const close = offsets.filter(offset => Math.abs(offset-center) <= 90);
  if (close.length < 5 || center < minInputOffset || center > maxInputOffset) return null;
  return Math.round(center/5)*5;
}

function paintInputLevel(peak) {
  const meter = document.getElementById("guitar-input-meter");
  const label = document.getElementById("guitar-input-db");
  if (!meter || !label) return;
  const db = Math.max(-60,Math.min(0,Math.round(20*Math.log10(peak))));
  meter.value = db;
  label.textContent = db > -2 ? "Перегрузка" : db <= -60 ? "—" : db+" dBFS";
}

function receiveInputTest(reading) {
  if (!inputCheck.test) return;
  if (reading?.midi !== undefined) inputCheck.heard = "Слышу "+reading.note+reading.octave;
  else if (reading?.chord) inputCheck.heard = "Слышу "+reading.chord;
  if (inputCheck.calibration?.ready && reading?.midi !== undefined && inputCheck.calibration.attacks.length < 80) {
    inputCheck.calibration.attacks.push(reading);
  }
  const label = document.getElementById("input-test-heard");
  if (label && label.textContent !== inputCheck.heard) label.textContent = inputCheck.heard;
}

function stopInputTest(message = "", keepProposal = true) {
  const {test,calibration} = inputCheck;
  if (calibration) {
    cancelAnimationFrame(calibration.frame);
    silence();
  }
  Object.assign(inputCheck,{test:null,calibration:null,message,heard:""});
  if (!keepProposal) Object.assign(inputCheck,{proposal:null,timingMessage:""});
  if (test && ["loading","listening"].includes(tuner.state.phase)) tuner.stop();
}

async function startInputTest(test, calibrate = false) {
  if (tuner.state.finding) {
    toast("Дождись завершения поиска аудиовходов.");
    return;
  }
  if (calibrate && (progress.muted || !progress.volume)) {
    toast("Включи звук, чтобы услышать отсчёт.");
    return;
  }
  stopInputTest();
  stopLessonPlayback();
  metronome.stop();
  silence();
  const run = calibrate ? {attacks:[],status:"Ожидаю доступ к аудиовходу…",ready:false} : null;
  Object.assign(inputCheck,{test,calibration:run,message:""});
  if (run) Object.assign(inputCheck,{proposal:null,timingMessage:""});
  render();
  await tuner.start(tuner.state.device,test === "chord" ? "input-chord" : "input-note");
  if (!run || inputCheck.calibration !== run || tuner.state.phase !== "listening") return;
  try {
    const beat = 60/65;
    const ticket = await Music.playScore([],{beat,meter:4,duration:8*beat,guide:true,countIn:true});
    if (inputCheck.calibration !== run) return;
    if (!ticket) throw new Error("Playback unavailable");
    const {context,start,origin} = ticket;
    run.ready = true;
    function frame() {
      if (inputCheck.calibration !== run) return;
      const elapsed = context.currentTime-start;
      if (elapsed >= 8*beat+0.33) {
        const offset = calibrationOffset(run.attacks,start,beat,Music.openStrings[2]);
        inputCheck.proposal = offset;
        inputCheck.timingMessage = offset === null ? "Не набралось пяти ровных ударов по открытой третьей струне. Попробуй ещё раз." : "";
        stopInputTest();
        render();
        return;
      }
      run.status = elapsed < 0 ? "Отсчёт · "+Math.min(4,Math.max(1,Math.floor((context.currentTime-origin)/beat)+1))
        : "Удар "+Math.min(8,Math.floor(elapsed/beat)+1)+" из 8";
      const label = document.getElementById("calibration-status");
      if (label && label.textContent !== run.status) label.textContent = run.status;
      run.frame = requestAnimationFrame(frame);
    }
    frame();
  } catch {
    if (inputCheck.calibration !== run) return;
    inputCheck.timingMessage = "Не удалось запустить отсчёт. Попробуй ещё раз.";
    stopInputTest();
    render();
  }
}

function syncInputCheck() {
  if (!inputCheck.test || route().page !== "audio-check") return;
  if (tuner.state.phase === "error") {
    stopInputTest(tuner.state.error);
    render();
    return;
  }
  const label = document.getElementById("input-test-status");
  if (!label) return;
  label.textContent = tuner.state.phase === "loading" ? "Ожидаю доступ к аудиовходу…"
    : inputCheck.calibration ? "Готовь открытую третью струну." : inputCheck.test === "chord" ? "Сыграй открытый Em, C или G." : "Сыграй одну струну.";
}
