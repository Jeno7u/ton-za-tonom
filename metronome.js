"use strict";

// Use audio time for clicks. The screen and main thread can repaint independently.
function createMetronome(settings, onBeat) {
  let clock;
  let timer;
  let nextTime = 0;
  let step = 0;
  let active = false;
  let generation = 0;
  let scheduled = [];
  let ending;
  let plan;
  let taps = [];

  function stop() {
    active = false;
    generation++;
    clearInterval(timer);
    clearTimeout(ending);
    for (const item of scheduled) {
      clearTimeout(item.visual);
      item.voice?.stop();
    }
    scheduled = [];
    onBeat(-1, 0);
  }

  function schedule() {
    const now = clock.currentTime;
    scheduled = scheduled.filter(item => item.time + 0.08 > now);
    // Recover from a delayed timer without releasing a burst of old clicks.
    if (!plan && nextTime < now) nextTime = now + 0.012;
    while (nextTime < now + 0.1) {
      if (plan && step >= plan.steps) {
        clearInterval(timer);
        const token = generation;
        ending = setTimeout(() => {
          if (generation !== token) return;
          const complete = plan.complete;
          stop();
          complete();
        },Math.max(0,(nextTime + plan.tail - now) * 1000));
        break;
      }
      const { beats, division, accent, bpm } = settings();
      const beat = Math.floor(step / division) % beats;
      const isBeat = step % division === 0;
      const time = nextTime;
      const voice = time >= now ? Music.clickAt(time, isBeat && beat === 0 && accent, !isBeat) : null;
      const token = generation;
      const index = Math.floor(step / division);
      const side = index % 2;
      const visual = isBeat ? setTimeout(() => {
        if (active && generation === token) onBeat(beat, side, index, time);
      }, Math.max(0, (time - now) * 1000)) : undefined;
      scheduled.push({time, voice, visual});
      nextTime += 60 / (bpm * division);
      step++;
    }
  }

  async function start(round = null) {
    stop();
    plan = round;
    active = true;
    const token = generation;
    try {
      clock = await Music.ready();
      if (!active || generation !== token) return;
      const firstBeat = clock.currentTime + 0.035;
      nextTime = firstBeat;
      step = 0;
      schedule();
      timer = setInterval(schedule, 24);
      return firstBeat;
    } catch (error) {
      if (token === generation) stop();
      throw error;
    }
  }

  function tap(time) {
    if (taps.length && (time - taps.at(-1) > 2200 || time <= taps.at(-1))) taps = [];
    if (taps.length && time - taps.at(-1) < 120) return null;
    taps.push(time);
    taps = taps.slice(-6);
    return taps.length < 2 ? null : Math.round(60000 * (taps.length - 1) / (time - taps[0]));
  }

  function leave() {
    stop();
    taps = [];
  }

  return { start, stop, tap, leave, get active() { return active; } };
}
