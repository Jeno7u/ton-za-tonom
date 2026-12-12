"use strict";

const scorePractice={run:null,lesson:"first-piece",voice:"melody",part:0,bpm:55,level:"anchors",key:"C",fresh:null,report:null,message:""};

function prepareReadingPractice(id) {
  stopReadingPractice();
  const valid=id==="fresh" || (Object.hasOwn(ReadingCourse.byId,id) && readingCanCheck(ReadingCourse.byId[id]));
  scorePractice.lesson=valid ? id : "first-piece";
  Object.assign(scorePractice,{voice:"melody",part:0,report:null,message:""});
  if(id==="fresh") renewReadingPhrase();
  else scorePractice.bpm=ReadingCourse.byId[scorePractice.lesson].bpm;
}
function renewReadingPhrase() {
  if(scorePractice.run) return;
  stopLessonPlayback();
  scorePractice.fresh=ReadingGenerator.generate(scorePractice.level,scorePractice.key);
  Object.assign(scorePractice,{report:null,message:"",part:0});
}
function practiceSource() {
  if(scorePractice.lesson!=="fresh") return ReadingCourse.byId[scorePractice.lesson];
  return scorePractice.fresh ??= ReadingGenerator.generate(scorePractice.level,scorePractice.key);
}
function practiceRange() {
  const size=practiceSource().sample.bars.length;
  const part=scorePractice.part;
  if(part>0 && part<=size) return [part-1,part];
  if(part<0) {
    const first=(-part-1)*4;
    if(first<size) return [first,Math.min(first+4,size)];
  }
  return [0,size];
}
function practicePiece() {
  const source=practiceSource();
  const sample=source.sample.bassBars && scorePractice.voice==="bass" ? {...source.sample,bars:source.sample.bassBars,bassBars:undefined} : {...source.sample,bassBars:undefined};
  const [first,last]=practiceRange();
  return {...Staff.fragment(sample,first,last),startBar:first && source.sample.pickup ? first-1 : first};
}
function readingBarLabel(source,index) {
  return source.sample.pickup && index===0 ? "Затакт" : "Такт "+(index+(source.sample.pickup ? 0 : 1));
}
function scoreTake(piece,attacks,start,beat,correction) {
  const entries=Staff.performance(piece).filter(event=>event.pitch!==null && !event.tiedFrom);
  const hits=attacks.map(attack=>({...attack,at:(attack.time-start-correction)/beat}));
  const tolerance=Math.min(.16,beat*.23);
  return entries.map((event,index)=>{
    const before=entries[index-1],after=entries[index+1];
    const left=before ? (before.at+event.at)/2 : event.at-.45;
    const right=after ? (event.at+after.at)/2 : event.at+event.beats;
    const nearby=hits.filter(attack=>attack.at>=left && attack.at<right).sort((a,b)=>Math.abs(a.at-event.at)-Math.abs(b.at-event.at));
    const correct=nearby.find(attack=>attack.midi===event.pitch);
    if(!correct) return {event,kind:nearby.length ? "wrong" : "missing",heard:nearby[0]};
    const offset=(correct.at-event.at)*beat;
    return {event,kind:Math.abs(offset)<=tolerance ? "hit" : offset<0 ? "early" : "late",offset};
  });
}
function readingPlayPage() {
  const {run,part,bpm,report,message,lesson,level,key}=scorePractice;
  const source=practiceSource(),piece=practicePiece();
  const correction=inputOffset();
  const [first,last]=practiceRange();
  const eligible=ReadingCourse.lessons.filter(readingCanCheck);
  const chunks=source.sample.bars.length>4 ? Array.from({length:Math.ceil(source.sample.bars.length/4)},(_,i)=>[-i-1,"Фраза "+(i+1)+" · "+readingBarLabel(source,i*4)+"–"+readingBarLabel(source,Math.min(i*4+3,source.sample.bars.length-1))]) : [];
  return '<div class="inner-page reading-page">'+
    '<a class="breadcrumb" href="'+(lesson==="fresh" ? "#reading" : "#reading/"+lesson)+'">'+(lesson==="fresh" ? "Курс чтения нот" : "Вернуться к уроку")+'</a>'+
    sectionHeading("Читай и играй",lesson==="fresh" ? "Незнакомая фраза для первого чтения. Сначала просмотри её, затем сыграй и сравни с эталоном." : "Проверь одноголосную партию по высоте и моментам атак. Длительности удержания и тишину оцени самостоятельно.")+
    '<section class="panel score-example" aria-label="Игра по нотному стану">'+
    '<h2>'+source.title+'</h2>'+
    (!run ? '<div class="score-settings"><label for="reading-play-source">Материал<select id="reading-play-source">'+optionList([["fresh","Новая фраза с листа"],...eligible.map(item=>[item.id,item.title])],lesson)+'</select></label>'+
      (lesson==="fresh" ? '<label for="reading-play-level">Уровень<select id="reading-play-level">'+optionList(ReadingGenerator.levels,level)+'</select></label><label for="reading-play-key">Тональность<select id="reading-play-key">'+optionList([["C","До мажор"],["G","Соль мажор"],["F","Фа мажор"],["D","Ре мажор"],["A","Ля мажор"],["Bb","Си-бемоль мажор"]],key)+'</select></label>' : '')+
      (source.sample.bassBars ? '<label for="reading-play-voice">Голос<select id="reading-play-voice">'+optionList([["melody","Верхний голос"],["bass","Бас"]],scorePractice.voice)+'</select></label>' : '')+
      '</div>' : '')+
    Staff.render(piece,{player:true})+
    '<p id="reading-play-status" class="score-status" role="status">'+(message || run?.status || "Сначала просмотри ключ, размер и диапазон. Играй по одной ноте за раз.")+'</p>'+
    (run ? btn("reading-stop","Остановить",{cls:"button primary",symbol:"stop"}) :
      '<div class="score-settings"><label for="reading-play-part">Фрагмент<select id="reading-play-part">'+optionList([[0,"Весь пример"],...chunks,...source.sample.bars.map((bar,i)=>[i+1,readingBarLabel(source,i)])],part)+'</select></label>'+
      '<label for="reading-play-bpm">'+(piece.unit===8 ? "Большие доли" : "Темп")+'<select id="reading-play-bpm">'+optionList([...new Set([40,45,50,55,60,65,70,80,90,100,bpm])].sort((a,b)=>a-b).map(tempo=>[tempo,tempo+" уд/мин"]),bpm)+'</select></label></div>'+
      '<div class="actions">'+btn("reading-untimed","Играть без отсчёта",{cls:"button lime",symbol:"mic"})+btn("reading-timed","Играть под метроном",{cls:"button primary",symbol:"play"})+
      btn("reading-listen","Послушать после попытки",{cls:"button subtle",symbol:"sound"})+btn("stop-sample","Остановить эталон",{cls:"button subtle"})+
      (lesson==="fresh" ? btn("reading-new","Новая фраза",{cls:"button subtle"}) : '')+link("audio-check","Проверить аудиовход","button subtle")+'</div>'+
      '<p>Без отсчёта следующий звук выделяется после верного. Под метрономом играешь в общем темпе, затем получаешь отчёт. '+(source.position?.[0] ? "Для этой фразы используй лады "+source.position.join("–")+". Проверка по звуку определяет высоту, выбор струны контролируй сам. " : '')+(correction ? "Поправка времени · "+formatOffset(correction)+"." : '')+'</p>'+
      '<details class="tab-key"><summary>Подсказка по струнам и ладам</summary><ol class="score-positions">'+piece.bars.map((bar,i)=>'<li><b>'+readingBarLabel(source,first+i)+'</b> '+Staff.timeline({...piece,bars:[bar]}).map(note=>note.pitch===null ? "пауза" : note.tiedFrom ? "продолжение звука" : note.school+" · "+Staff.positionText(note.pitch,...(source.position ?? [0,4]))).join(" / ")+'</li>').join("")+'</ol></details>')+
    '</section>'+(report ? readingTakeReport(report) : '')+'</div>';
}
function readingTakeReport(report) {
  if(report.kind==="free") return '<section class="panel result"><h2 id="reading-result" tabindex="-1">'+report.correct+' из '+report.correct+' нот сыграны</h2><p>'+(report.mistakes ? "Ошибочных атак · "+report.mistakes+"." : "Все высоты получились с первого раза.")+' Ритм и удержание проверь отдельным проходом.</p><div class="actions">'+btn("reading-timed","Попробовать под метроном",{cls:"button primary",symbol:"play"})+'</div></section>';
  const hits=report.notes.filter(result=>result.kind==="hit").length;
  const groups=[...new Set(report.notes.map(result=>result.event.pass))];
  return '<section class="panel changes-report"><h2 id="reading-result" tabindex="-1">'+hits+' из '+report.notes.length+' нот сыграны вовремя</h2>'+
    '<p>'+report.bpm+' уд/мин. Верная высота · '+report.notes.filter(result=>!["wrong","missing"].includes(result.kind)).length+' из '+report.notes.length+'. Оценка относится к началу звуков, без измерения их полного удержания.</p>'+
    '<ol class="changes-results">'+groups.map(pass=>{
      const notes=report.notes.filter(result=>result.event.pass===pass);
      const number=report.first+notes[0].event.measure;
      return '<li class="reading-bar-result"><b>'+readingBarLabel(practiceSource(),number)+' · '+notes.filter(result=>result.kind==="hit").length+'/'+notes.length+' вовремя</b>'+
        btn("reading-repeat","Повторить этот такт",{cls:"button subtle",value:number+1})+'<ol>'+notes.map(result=>'<li>'+result.event.school+' · <span class="change-result '+result.kind+'">'+noteResultText(result)+'</span></li>').join("")+'</ol></li>';
    }).join("")+'</ol></section>';
}
function noteResultText(result) {
  if(result.kind==="hit") return "вовремя";
  if(result.kind==="wrong") return "услышал "+result.heard.note+result.heard.octave;
  if(result.kind==="missing") return "звук не распознан";
  const milliseconds=Math.round(Math.abs(result.offset)*20)*50;
  return (result.kind==="early" ? "раньше" : "позже")+" примерно на "+milliseconds+" мс";
}
function paintReadingPractice(event,status) {
  const run=scorePractice.run;
  if(!run || (run.status===status && run.highlight===(event?.index ?? -1))) return;
  run.status=status; run.highlight=event ? event.index : -1;
  syncReadingPractice();
}
function syncReadingPractice() {
  const run=scorePractice.run;
  if(!run) return;
  const label=document.getElementById("reading-play-status");
  if(!label) return;
  if(label.textContent!==run.status) label.textContent=run.status;
  for(const note of main.querySelectorAll("[data-score-event]")) note.classList.toggle("staff-playing",Number(note.dataset.scoreEvent)===run.highlight);
}
function stopReadingPractice(message="") {
  const run=scorePractice.run;
  if(!run) return;
  Object.assign(scorePractice,{run:null,message});
  cancelAnimationFrame(run.frame);
  if(run.timed) silence();
  if(tuner.state.mode==="score" && ["loading","listening"].includes(tuner.state.phase)) tuner.stop();
}
function finishReadingPractice(report) {
  scorePractice.report=report;
  stopReadingPractice();
  render();
  document.getElementById("reading-result")?.focus({preventScroll:true});
}
async function startReadingPractice(timed) {
  if(scorePractice.run) return;
  if(tuner.state.finding) {toast("Дождись завершения поиска аудиовходов.");return;}
  if(timed && (progress.muted || !progress.volume)) {toast("Включи звук, чтобы услышать отсчёт.");return;}
  metronome.stop(); stopLessonPlayback(); silence();
  const piece=practicePiece(),source=practiceSource();
  const entries=Staff.performance(piece),targets=entries.filter(event=>event.pitch!==null && !event.tiedFrom);
  if(!targets.length) {toast("В этом фрагменте нет новых атак. Выбери другой.");return;}
  const run={timed,targets,note:0,mistakes:0,attacks:[],status:"Ожидаю доступ к аудиовходу…",highlight:-1,ready:false};
  Object.assign(scorePractice,{run,report:null,message:""});
  render();
  await tuner.start(tuner.state.device,"score");
  if(scorePractice.run!==run) return;
  if(tuner.state.phase!=="listening") {stopReadingPractice(tuner.state.error);render();return;}
  if(!timed) {run.ready=true;paintReadingPractice(targets[0],"Сыграй выделенную ноту · 1 из "+targets.length);return;}
  try {
    const {beat,pulse,meter}=Staff.clock(piece,scorePractice.bpm);
    const {duration}=Staff.schedule(piece,beat);
    const pickup=piece.pickup ? piece.bars[0].reduce((sum,event)=>sum+event.beats,0)*beat/pulse : 0;
    const ticket=await Music.playScore([],{beat:pulse,meter,duration,guide:true,countIn:true,pickup});
    if(scorePractice.run!==run) return;
    if(!ticket) throw new Error("Playback unavailable");
    const {context,start,origin}=ticket,correction=inputOffset()/1000;
    run.ready=true;
    function frame() {
      if(scorePractice.run!==run) return;
      const elapsed=context.currentTime-start;
      if(elapsed>=duration+.55) {
        finishReadingPractice({notes:scoreTake(piece,run.attacks,start,beat,correction),bpm:scorePractice.bpm,first:practiceRange()[0]});
        return;
      }
      if(elapsed<0) paintReadingPractice(null,"Отсчёт · "+Math.min(meter,Math.max(1,Math.floor((context.currentTime-origin)/pulse)+1)));
      else if(elapsed<duration) {
        const event=entries.findLast(entry=>entry.at*beat<=elapsed);
        paintReadingPractice(event,readingBarLabel(source,practiceRange()[0]+event.measure)+" · читай дальше");
      } else paintReadingPractice(null,"Проверяю фрагмент…");
      run.frame=requestAnimationFrame(frame);
    }
    frame();
  } catch {
    if(scorePractice.run!==run) return;
    stopReadingPractice("Не удалось запустить метроном. Попробуй ещё раз.");render();
  }
}
function receiveReadingAttack(reading) {
  const run=scorePractice.run;
  if(!run?.ready || !reading || !Number.isInteger(reading.midi)) return;
  if(run.timed) {if(run.attacks.length<2048)run.attacks.push(reading);return;}
  const expected=run.targets[run.note];
  if(reading.midi!==expected.pitch) {
    run.mistakes++;
    const octave=Music.pc(reading.midi)===Music.pc(expected.pitch) ? " Проверь октаву." : " Попробуй ещё раз.";
    paintReadingPractice(expected,"Слышу "+reading.note+reading.octave+"."+octave);return;
  }
  run.note++;
  if(run.note===run.targets.length) {finishReadingPractice({kind:"free",correct:run.note,mistakes:run.mistakes});return;}
  paintReadingPractice(run.targets[run.note],"Верно. Следующая нота · "+(run.note+1)+" из "+run.targets.length);
}
