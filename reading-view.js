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
        <p>Если знаешь, как устроен стан, но ещё не играл по нотам, начни с трёх открытых струн. Пройдёшь первую позицию, ритм, четыре тональности и смену позиции. В конце разберёшь 16-тактовый этюд.</p>
        <div class="actions">${link("reading/"+next.id,done === lessons.length ? "Повторить курс" : done ? "Продолжить чтение" : "Начать с опорных нот","button lime","play")}</div>
      </div>
      <div class="reading-preview"><p>Первая пьеса · фрагмент</p>${Staff.render(Staff.score(ReadingCourse.byId["first-piece"].sample.bars.slice(0,2),4,"G"))}</div>
    </section>
    <section class="reading-route" aria-labelledby="reading-path">
      <div class="section-heading"><div><h2 id="reading-path">Путь по урокам</h2><p>${lessons.length} уроков и ${tasks} заданий. В каждом есть ноты, аудиопример и игра на грифе.</p></div>
        ${courseMeter(done,lessons.length,"уроков")}</div>
      ${ReadingCourse.groups.map(([title,group]) => `<section class="course-group"><h3>${title}</h3>
        ${pathCards(group,{ordered:lessons,completed:progress.readingCompleted,href:"reading",next:done<lessons.length ? next : null})}</section>`).join("")}
    </section>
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
        ${lesson.id === "first-piece" ? link("play/read-score","Сыграть 2 такта с проверкой","button primary","mic") : ""}
      </div>
      <p class="score-status" id="score-status" role="status">В режиме игры под щелчки первый такт — отсчёт. Дальше сыграй ноты сам.</p>
      <details class="tab-key"><summary>Подсказка по струнам и ладам</summary><ol class="score-positions">
        ${sample.bars.map((bar,i) => {
          const notes = Staff.timeline(sample).filter(event => event.measure === i);
          return `<li><b>${sample.meter ? "Такт "+(i+1) : "Ноты слева направо"}</b> ${notes.map(event => event.pitch === null ? "пауза" : event.tiedFrom ?
            event.school+" продолжается" : event.school+" · "+Staff.positionText(event.pitch,...(lesson.position ?? [0,4]))).join(" / ")}</li>`;
        }).join("")}</ol></details>
    </section>
    <section class="panel hands-on"><h2>С гитарой в руках</h2><ol>${lesson.drill.map(step => `<li>${step}</li>`).join("")}</ol>
      <p>Перед следующим уроком сыграй пример дважды без остановок в выбранном темпе. Для чтения вслух сначала называй звуки, затем отдельно считай ритм.</p>
    </section>
    ${taskView(session)}
  </div>`;
}

function clearScorePlayback() {
  for (const event of main.querySelectorAll(".staff-playing")) event.classList.remove("staff-playing");
  const status = document.getElementById("score-status");
  if (status) status.textContent = "В режиме игры под щелчки первый такт — отсчёт. Дальше сыграй ноты сам.";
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
  const piece = {...whole,bars:whole.bars.slice(first,last)};
  const compound = piece.unit === 8;
  const beat = 60/bpm/(compound ? 1.5 : 1);
  const {notes,duration} = Staff.schedule(piece,beat);
  const entries = Staff.timeline(piece);
  const base = whole.bars.slice(0,first).reduce((sum,bar) => sum+bar.length,0);
  const playback = {clear:clearScorePlayback};
  lessonPlayback = playback;

  const meter = compound ? 2 : piece.meter || 4;
  const pulse = compound ? beat*1.5 : beat;
  const queue = (countIn,startAt) => Music.playScore(notes,{beat:pulse,meter,duration,guide,countIn,startAt}).catch(() => null);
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
        const statusNode = document.getElementById("score-status");
        if (statusNode && statusNode.textContent !== status) statusNode.textContent = status;
        const next = event ? base+event.index : -1;
        if (active !== next) {
          for (const group of main.querySelectorAll("[data-score-event]")) group.classList.toggle("staff-playing",Number(group.dataset.scoreEvent) === next);
          active = next;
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
