"use strict";

window.Music = (() => {
  const letters = ["C", "D", "E", "F", "G", "A", "B"];
  const naturals = [0, 2, 4, 5, 7, 9, 11];
  const syllables = ["До", "Ре", "Ми", "Фа", "Соль", "Ля", "Си"];
  const roots = ["C", "D♭", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"];
  const scales = {
    major: { name: "Мажорная", offsets: [0, 2, 4, 5, 7, 9, 11, 12], steps: [0, 1, 2, 3, 4, 5, 6, 7], formula: "Т · Т · П · Т · Т · Т · П" },
    minor: { name: "Натуральная минорная", offsets: [0, 2, 3, 5, 7, 8, 10, 12], steps: [0, 1, 2, 3, 4, 5, 6, 7], formula: "Т · П · Т · Т · П · Т · Т" },
    harmonic: { name: "Гармоническая минорная", offsets: [0, 2, 3, 5, 7, 8, 11, 12], steps: [0, 1, 2, 3, 4, 5, 6, 7], formula: "Т · П · Т · Т · П · 3 П · П" },
    pentMajor: { name: "Мажорная пентатоника", offsets: [0, 2, 4, 7, 9, 12], steps: [0, 1, 2, 4, 5, 7], formula: "Т · Т · 3 П · Т · 3 П" },
    pentMinor: { name: "Минорная пентатоника", offsets: [0, 3, 5, 7, 10, 12], steps: [0, 2, 3, 4, 6, 7], formula: "3 П · Т · Т · 3 П · Т" },
  };
  const chords = {
    major: { name: "Мажор", offsets: [0, 4, 7] },
    minor: { name: "Минор", offsets: [0, 3, 7] },
    dim: { name: "Уменьшённое", offsets: [0, 3, 6] },
    aug: { name: "Увеличенное", offsets: [0, 4, 8] },
  };
  const intervals = {
    1: "Малая секунда", 2: "Большая секунда", 3: "Малая терция",
    4: "Большая терция", 5: "Чистая кварта", 7: "Чистая квинта",
    8: "Малая секста", 9: "Большая секста", 12: "Чистая октава",
  };
  const openStrings = [64, 59, 55, 50, 45, 40];
  const pc = value => ((value % 12) + 12) % 12;

  function spelling(pitch, root, steps) {
    const index = (letters.indexOf(roots[pc(root)][0]) + steps) % 7;
    const delta = pc(pitch - naturals[index] + 6) - 6;
    return letters[index] + (delta < 0 ? "♭".repeat(-delta) : "♯".repeat(delta));
  }

  function notation(pitch, { root = 0, mode = "fixed", scale, names = {} } = {}) {
    const offset = pc(pitch - root);
    const degree = scale?.offsets.indexOf(offset) ?? -1;
    const steps = degree >= 0 ? scale.steps[degree] : undefined;
    const name = names[pc(pitch)] ?? (steps === undefined ? (offset === 0 ? roots[pc(root)] : roots[pc(pitch)]) : spelling(pitch, root, steps));
    if (mode === "fixed") return { name, syllable: syllables[letters.indexOf(name[0])] + name.slice(1) };
    const relative = steps === undefined ? roots[offset] : spelling(offset, 0, steps);
    return { name, syllable: syllables[letters.indexOf(relative[0])] + relative.slice(1) };
  }

  function ascendingScale(root, kind) {
    return scales[kind].offsets.map(offset => root + offset);
  }

  function chordNotes(root, kind) {
    return chords[kind].offsets.map(offset => root + offset);
  }

  function chordSpellings(root, kind) {
    return Object.fromEntries(chordNotes(root, kind).map((pitch, i) => [pc(pitch), spelling(pitch, root, i * 2)]));
  }

  function sameClasses(first, second) {
    const a = new Set(first.map(pc));
    const b = new Set(second.map(pc));
    return a.size === b.size && [...a].every(note => b.has(note));
  }

  let audio;
  let master;
  let volume = 1;
  let generation = 0;
  const voices = new Set();

  function setVolume(percent, muted) {
    // Half travel matches the original level, with double the gain at full travel.
    volume = muted ? 0 : percent / 50;
    if (master) master.gain.setTargetAtTime(volume, audio.currentTime, 0.008);
  }

  async function ready() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) throw new Error("Audio unavailable");
    if (!audio) {
      audio = new Audio();
      master = audio.createGain();
      master.gain.value = volume;
      const limiter = audio.createDynamicsCompressor();
      limiter.threshold.value = -3;
      limiter.knee.value = 0;
      limiter.ratio.value = 16;
      master.connect(limiter).connect(audio.destination);
    }
    if (audio.state !== "running") await audio.resume();
    return audio;
  }

  function clickAt(time, accented, subdivision) {
    const osc = audio.createOscillator();
    const envelope = audio.createGain();
    const duration = subdivision ? 0.026 : 0.045;
    osc.frequency.value = subdivision ? 660 : accented ? 1430 : 960;
    envelope.gain.setValueAtTime(0.0001, time);
    envelope.gain.exponentialRampToValueAtTime(subdivision ? 0.09 : accented ? 0.32 : 0.22, time + 0.002);
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    osc.connect(envelope).connect(master);
    osc.onended = () => { osc.disconnect(); envelope.disconnect(); };
    osc.start(time);
    osc.stop(time + duration + 0.001);
    return osc;
  }

  function queueNote(note,time,duration,ring,size) {
    const partials = ring ? [0.12, 0.043, 0.019, 0.009] : [0.13, 0.026];
    partials.forEach((level, partial) => {
      const oscillator = audio.createOscillator();
      const envelope = audio.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = 440 * 2 ** ((note - 69) / 12) * (partial + 1);
      envelope.gain.setValueAtTime(0.0001, time);
      envelope.gain.exponentialRampToValueAtTime(level / Math.sqrt(size), time + Math.min(duration/3,ring ? 0.006 : 0.018));
      envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration / (1 + partial * 0.45));
      oscillator.connect(envelope).connect(master);
      voices.add(oscillator);
      oscillator.onended = () => {
        oscillator.disconnect();
        envelope.disconnect();
        voices.delete(oscillator);
      };
      oscillator.start(time);
      oscillator.stop(time + duration + 0.02);
    });
  }

  async function play(notes, sequence = false, spacing = 0.43, ring = false) {
    if (sequence || notes.length > 1) silence();
    const ticket = generation;
    await ready();
    if (ticket !== generation) return;
    const start = audio.currentTime + 0.025;
    const groups = sequence ? notes.map(note => Array.isArray(note) ? note : [note]) : [notes];
    groups.forEach((group, index) => {
      const time = start + index * spacing;
      const duration = ring ? 1.25 : sequence ? Math.min(0.74, spacing * 0.93) : 0.74;
      group.forEach(note => queueNote(note,time,duration,ring,ring ? notes.length : group.length));
    });
    return start;
  }

  async function playScore(notes,{beat,meter,duration,guide,countIn,startAt,pickup=0}) {
    if (startAt === undefined) silence();
    const ticket = generation;
    const context = await ready();
    if (ticket !== generation) return null;
    const origin = startAt ?? context.currentTime + 0.08;
    const phase = pickup ? (meter-pickup%meter)%meter : 0;
    const lead = guide && countIn ? (phase || meter) : 0;
    const start = origin + lead*beat;
    if (guide) {
      for (let i=0; i<lead + Math.ceil(duration/beat - 0.0001); i++) {
        const click = clickAt(origin+i*beat,(i+(countIn ? 0 : phase))%meter === 0,false);
        const ended = click.onended;
        voices.add(click);
        click.onended = () => { ended(); voices.delete(click); };
      }
    } else for (const note of notes) queueNote(note.pitch,start+note.offset,note.length*0.94,true,notes.filter(other => Math.abs(other.offset-note.offset)<.00001).length);
    return {start,origin,context};
  }

  function answerSignal(correct) {
    if (!volume || audio?.state !== "running") return;
    const start = audio.currentTime+.006;
    const tones = correct ? [76,83] : [58,53];
    tones.forEach((note,i) => queueNote(note,start+i*.087,.16,false,2));
  }

  function silence() {
    generation++;
    for (const voice of voices) voice.stop();
    voices.clear();
  }

  return { roots, scales, chords, intervals, openStrings, pc, spelling, notation, ascendingScale, chordNotes, chordSpellings, sameClasses, play, playScore, answerSignal, silence, ready, clickAt, setVolume };
})();
