"use strict";

let lessonPlayback;

function lessonPlayer(sample, session) {
  const options = session.sampleOptions ??= {speed:100,part:0,loop:false};
  const parts = sample.parts ?? [];
  return `<div class="lesson-player"><div class="lesson-player-controls">
      <label>Скорость<select data-example-option="speed">${optionList([[100,"100%"],[75,"75%"],[50,"50%"]],options.speed)}</select></label>
      ${parts.length ? `<label>Фрагмент<select data-example-option="part">${optionList([[0,"Весь пример"],...parts.map(([name],i) => [i+1,name])],options.part)}</select></label>` : ""}
    </div>
    <label class="example-loop"><input type="checkbox" data-example-option="loop" ${options.loop ? "checked" : ""}> Повторять фрагмент</label>
    <div class="actions">${btn("sample","Послушать",{cls:"button lime",symbol:"sound"})}${btn("stop-sample","Стоп",{cls:"button subtle"})}</div></div>`;
}

function highlightLessonColumn(column) {
  for (const cell of main.querySelectorAll("[data-example-column]")) cell.classList.toggle("example-active",Number(cell.dataset.exampleColumn) === column);
}

function stopLessonPlayback() {
  if (!lessonPlayback) return;
  cancelAnimationFrame(lessonPlayback.frame);
  lessonPlayback.clear?.();
  lessonPlayback = null;
  silence();
  highlightLessonColumn(-1);
}

async function playLessonExample(sample,{speed,part,loop}) {
  if (progress.muted || !progress.volume) {
    toast("Звук выключен. Увеличь громкость в верхней панели.");
    return;
  }
  if (metronome.active) {
    metronome.stop();
    render({preserve:true});
  }
  stopLessonPlayback();
  const [,first,last] = sample.parts?.[part-1] ?? [null,0,sample.columns.length];
  const groups = sample.columns.slice(first,last).map(group => group.map(Guitar.pitch));
  const spacing = sample.spacing * 100 / speed;
  const playback = {};
  lessonPlayback = playback;

  async function cycle() {
    try {
      const audio = await Music.ready();
      if (lessonPlayback !== playback) return;
      const start = await play(groups,true,spacing);
      if (lessonPlayback !== playback) return;
      if (start === undefined) {
        stopLessonPlayback();
        return;
      }
      let previous = -2;
      function paint() {
        const index = Math.floor((audio.currentTime - start) / spacing);
        if (index >= groups.length) {
          if (loop) void cycle();
          else stopLessonPlayback();
          return;
        }
        if (previous !== index) {
          highlightLessonColumn(index < 0 ? -1 : first+index);
          previous = index;
        }
        playback.frame = requestAnimationFrame(paint);
      }
      paint();
    } catch {
      if (lessonPlayback === playback) {
        stopLessonPlayback();
        toast("Браузер не смог включить звук. Попробуй ещё раз.");
      }
    }
  }

  await cycle();
}
