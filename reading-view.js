"use strict";

function readingHome() {
  const {lessons} = ReadingCourse;
  const done = progress.readingCompleted.length;
  const next = lessons.find(lesson => !progress.readingCompleted.includes(lesson.id)) ?? lessons[0];
  const tasks = lessons.reduce((count,lesson) => count + lesson.tasks.length,0);
  return `<div class="inner-page reading-page">
    <a class="breadcrumb" href="#course">Гитарный курс</a>
    <section class="reading-intro">
      <div>
        <p class="eyebrow">ОТДЕЛЬНЫЙ КУРС ДЛЯ ГИТАРЫ</p>
        <h1>Чтение с нотного стана</h1>
        <p>Последовательный путь от первых головок до самостоятельной игры. Все шесть струн, точный ритм, шесть мажорных тональностей и два минора, смена позиций, аккорды и два голоса. В конце — пьеса из 24 тактов.</p>
        <div class="actions">${link("reading/"+next.id,done === lessons.length ? "Повторить курс" : done ? "Продолжить чтение" : "Начать курс","button lime","play")}${btn("reading-new-page","Читать незнакомую фразу",{cls:"button hero-quiet"})}</div>
      </div>
      <div class="reading-preview"><p>Первая пьеса · фрагмент</p>${Staff.render(Staff.score(ReadingCourse.byId["first-piece"].sample.bars.slice(0,2),4,"G"))}</div>
    </section>
    <section class="panel reading-method"><h2>Как превратить знания в игру</h2>
      <ol><li><b>Посмотри.</b> Найди ключ, размер, диапазон и трудный переход до первого звука.</li>
        <li><b>Раздели.</b> Назови высоты, отдельно прохлопай ритм. Затем соедини на гитаре в медленном темпе.</li>
        <li><b>Проверь.</b> Сравни с эталоном после своей попытки. В проверке игры оцениваются высоты и атаки, длины и глушение проверь сам.</li>
        <li><b>Перенеси навык.</b> Прочитай новую посильную фразу с листа. Одно занятие может занимать 15–25 минут; сложный урок разбирай несколько дней.</li></ol>
      <p>Задания пройдены в ${done} из ${lessons.length} уроков. Практика на гитаре отмечена в ${progress.readingPlayed.length} из ${lessons.length}. Отметки независимы.</p>
    </section>
    <section class="reading-route" aria-labelledby="reading-path">
      <div class="section-heading"><div><h2 id="reading-path">Путь по урокам</h2><p>${lessons.length} уроков и ${tasks} заданий. В каждом есть ноты, аудиопример и игра на грифе.</p></div>
        ${courseMeter(done,lessons.length,"уроков")}</div>
      ${ReadingCourse.groups.map(([title,group,outcome],i) => `<details class="reading-stage" ${group.includes(next) ? "open" : ""}><summary><span>Этап ${i+1} · ${title}</span><small>Уроки · ${group.filter(lesson=>progress.readingCompleted.includes(lesson.id)).length} / ${group.length}</small></summary>
        <p class="stage-outcome">${outcome}</p>${pathCards(group,{ordered:lessons,completed:progress.readingCompleted,href:"reading",next:done<lessons.length ? next : null})}</details>`).join("")}
    </section>
    <section class="panel reading-method"><h2>После курса</h2><p>Читай понемногу каждый день. Для первого прохода бери материал проще разучиваемой пьесы. Постепенно расширяй тональности, диапазон и независимость голосов.</p>
      <p>Ориентиры для дальнейшего обучения — <a href="https://www.trinitycollege.com/resource?id=8862#page=79" target="_blank" rel="noopener">параметры чтения с листа Trinity</a>. Значения ритмических обозначений можно сверять в <a href="https://handbook.musescore.org/notation/rhythm-meter-and-measures" target="_blank" rel="noopener">справочнике нотной записи MuseScore</a>.</p></section>
  </div>`;
}

function readingLessonPage(lesson) {
  const session = sessionFor(lesson.id,"reading");
  const index = ReadingCourse.lessons.indexOf(lesson);
  const options = session.scoreOptions ??= {bpm:lesson.bpm,part:0,loop:false};
  const {sample}=lesson;
  const parts = lesson.parts ?? [];
  return `<div class="inner-page reading-page">
    <a class="breadcrumb" href="#reading">Все уроки чтения нот</a>
    ${sectionHeading(lesson.title,lesson.detail,"Чтение нот · урок "+(index+1)+" из "+ReadingCourse.lessons.length)}
    <section class="panel reading-theory">
      <h2>Разбор</h2><p>${lesson.intro}</p><ul>${lesson.facts.map(fact => `<li>${fact}</li>`).join("")}</ul>
    </section>
    ${lesson.legend ? `<section class="panel reading-legend"><h2>Знаки, которые встретятся</h2><dl>${lesson.legend.map(([symbol,meaning])=>`<div><dt>${symbol}</dt><dd>${meaning}</dd></div>`).join("")}</dl></section>` : ""}
    <section class="panel score-example" aria-labelledby="score-example-title">
      <h2 id="score-example-title">${lesson.sampleTitle}</h2>
      ${Staff.render(sample,{player:true})}
      <div class="score-settings">
        <label for="score-bpm">${sample.unit === 8 ? "Большие доли" : "Темп"} · <output id="score-bpm-value" for="score-bpm">${options.bpm} уд/мин</output>
          <input type="range" id="score-bpm" min="40" max="105" step="1" value="${options.bpm}"></label>
        ${parts.length ? `<label for="score-part">Фрагмент<select id="score-part">${optionList([[0,"Весь пример"],...parts.map(([name],i) => [i+1,name])],options.part)}</select></label>` : ""}
        <label class="example-loop"><input type="checkbox" id="score-loop" ${options.loop ? "checked" : ""}> Повторять</label>
      </div>
      <div class="actions">
        ${btn("score-demo","Послушать",{cls:"button lime",symbol:"sound"})}
        ${btn("score-guide","Играть под щелчки",{cls:"button subtle"})}
        ${btn("stop-sample","Остановить",{cls:"button subtle"})}
        ${readingCanCheck(lesson) ? btn("reading-select",sample.bassBars ? "Проверить голоса по отдельности" : "Сыграть с проверкой",{cls:"button primary",symbol:"mic",value:lesson.id}) : ""}
      </div>
      ${sample.bassBars || sample.bars.some(bar=>bar.some(event=>event.tones)) ? "<p>Аудиопроверка работает с одной мелодической линией. Одновременные звуки разбери по голосам, затем проверь совместное звучание сам.</p>" : ""}
      <p class="score-status" id="score-status" role="status">В режиме игры под щелчки первый такт — отсчёт. Дальше сыграй ноты сам.</p>
      <details class="tab-key"><summary>Подсказка по струнам и ладам</summary><ol class="score-positions">
        ${sample.bars.map((bar,i) => {
          const notes = Staff.timeline(sample).filter(event => event.measure === i);
          return `<li><b>${sample.meter ? readingBarLabel(lesson,i) : "Ноты слева направо"}</b> ${notes.map(event => event.pitch === null ? "пауза" : event.tiedFrom ?
            event.school+" продолжается" : (event.pitches.length>1 ? event.pitches.map(pitch=>Staff.positionText(pitch,...(lesson.position ?? [0,4]))).join(" вместе с ") : event.school+" · "+Staff.positionText(event.pitch,...(lesson.position ?? [0,4]),event.string))).join(" / ")}</li>`;
        }).join("")}</ol></details>
    </section>
    <section class="panel hands-on"><h2>С гитарой в руках</h2><ol>${lesson.drill.map(step => `<li>${step}</li>`).join("")}</ol>
      <h3>Готовность к следующей теме</h3><p>${lesson.ready}</p>
      <p class="hint">${lesson.pitfalls}</p>
      ${btn("reading-mastered",progress.readingPlayed.includes(lesson.id) ? "Практика отмечена. Снять отметку" : "Я сыграл пример целиком",{cls:"button subtle",extra:`aria-pressed="${progress.readingPlayed.includes(lesson.id)}"`})}
      <p class="field-help">Личная отметка после игры на инструменте. Решение заданий ниже сохраняется отдельно.</p>
    </section>
    ${taskView(session)}
  </div>`;
}

function clearScorePlayback() {
  for (const event of main.querySelectorAll(".staff-playing")) event.classList.remove("staff-playing");
  const status = document.getElementById("score-status") ?? document.getElementById("reading-play-status");
  if (status) status.textContent = "Эталон остановлен. Сыграй фразу сам или выбери другой фрагмент.";
}

async function startReadingScore(lesson,{bpm,part,loop},guide) {
  if (progress.muted || !progress.volume) {
    toast("Звук выключен. Увеличь громкость в верхней панели.");
    return;
  }
  metronome.stop();
  syncMetronomeDock("reading");
  stopLessonPlayback();
  const whole = lesson.sample;
  const [,first,last] = lesson.parts?.[part-1] ?? [null,0,whole.bars.length];
  const piece = Staff.fragment(whole,first,last);
  const {beat,pulse,meter} = Staff.clock(piece,bpm);
  const {notes,duration} = Staff.schedule(piece,beat);
  const entries = Staff.performance(piece);
  const address = event => {
    if (!event) return -1;
    return Staff.timeline(whole).find(note=>note.measure===event.measure+first && note.voice===event.voice && Math.abs(note.count-event.count)<1e-7)?.index ?? -1;
  };
  const playback = {clear:clearScorePlayback};
  lessonPlayback = playback;

  const pickup = piece.pickup ? piece.bars[0].reduce((sum,event)=>sum+event.beats,0)*beat/pulse : 0;
  const queue = (countIn,startAt) => Music.playScore(notes,{beat:pulse,meter,duration,guide,countIn,startAt,pickup}).catch(() => null);
  async function cycle(ready) {
    try {
      const ticket = await ready;
      if (lessonPlayback !== playback) return;
      if (!ticket) throw new Error("Score audio unavailable");
      let active = null;
      let queued = null;
      const {context,start,origin} = ticket;
      function paint() {
        const elapsed = context.currentTime-start;
        if (loop && !queued && elapsed >= duration-0.18) queued = queue(false,start+duration);
        if (elapsed >= duration) {
          if (queued) void cycle(queued);
          else stopLessonPlayback();
          return;
        }
        const event = elapsed < 0 ? null : entries.findLast(event => event.at * beat <= elapsed);
        const status = event ? (guide ? "Игра под щелчки" : "Слушаем пример") : guide ?
          "Отсчёт · "+Math.min(meter,Math.max(1,Math.floor((context.currentTime-origin)/pulse)+1)) : "Слушаем пример";
        const statusNode = document.getElementById("score-status") ?? document.getElementById("reading-play-status");
        if (statusNode && statusNode.textContent !== status) statusNode.textContent = status;
        const sounding = elapsed < 0 ? [] : [0,1].map(voice=>entries.findLast(note=>note.voice === voice && note.at*beat <= elapsed)).filter(note=>note && (note.at+note.beats)*beat > elapsed);
        const next = sounding.map(address);
        const key = next.join(":");
        if (active !== key) {
          for (const group of main.querySelectorAll("[data-score-event]")) group.classList.toggle("staff-playing",next.includes(Number(group.dataset.scoreEvent)));
          active = key;
        }
        playback.frame = requestAnimationFrame(paint);
      }
      paint();
    } catch {
      if (lessonPlayback === playback) { stopLessonPlayback(); toast("Браузер не смог включить звук. Попробуй ещё раз."); }
    }
  }

  await cycle(queue(true));
}
