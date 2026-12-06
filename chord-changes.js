"use strict";

const ChordChanges = (() => {
  const sets = {
    pop: {title:"Четыре аккорда в G", chords:["G","D","Em","C"]},
    anchored: {title:"Один палец меняет аккорд", chords:["Am","C","Am","C"]},
    rock: {title:"Открытые аккорды в A", chords:["A","D","E","D"]},
    minor: {title:"Минорный круг", chords:["Am","Dm","E","Am"]},
  };
  const presets = Object.entries(sets);
  const beats = 4;
  const minTempo = 45;
  const maxTempo = 120;
  const tail = 0.6;
  const defaultTempo = 60;

  function score(chords, attacks, start, bpm) {
    const quarter = 60 / bpm;
    const bar = quarter * beats;
    const tolerance = Math.min(0.20,quarter * 0.23);
    const lead = Math.min(0.45,quarter * 0.5);
    return chords.map((chord, index) => {
      const expected = start + bar * index;
      const end = expected + bar - (index < chords.length - 1 ? lead : 0);
      const played = attacks.filter(({time}) => time >= expected - lead && time < end);
      const closest = events => events.slice().sort((a,b) => Math.abs(a.time-expected) - Math.abs(b.time-expected))[0];
      const match = closest(played.filter(event => event.chord === chord));
      if (!match) {
        const other = closest(played);
        return other ? {kind:"wrong",chord:other.chord} : {kind:"missing"};
      }
      const offset = match.time - expected;
      return {kind:Math.abs(offset) <= tolerance ? "hit" : offset < 0 ? "early" : "late",offset};
    });
  }

  function createAttackTracker(sampleRate, fftSize, {minimumAge, repeats, riseRatio}) {
    const bin = sampleRate / fftSize;
    const lowBin = Math.ceil(70 / bin);
    const highBin = Math.floor(480 / bin);
    let background = 0;
    let lastRise = -Infinity;
    let pending = null;

    // Low-frequency energy marks pick attacks and attenuates the click track.
    function listen(time, spectrum) {
      let energy = 0;
      for (let i = lowBin; i <= highBin; i++) energy += 10 ** (spectrum[i] / 10);
      const level = Math.sqrt(energy);
      if (time - lastRise >= 0.14 && level > Math.max(0.0014,background * riseRatio,background + 0.0008)) {
        const onset = time - fftSize / (2 * sampleRate);
        pending = {time:onset, value:null, count:0};
        lastRise = time;
      }
      // Release slowly to prevent individual strings of one strum from becoming new attacks.
      background += (level - background) * (level > background ? 0.24 : 0.12);
      if (pending && time - pending.time > 0.55) pending = null;
    }

    function identify(time, value) {
      if (!pending || time - pending.time < minimumAge) return null;
      pending.count = value === pending.value ? pending.count + 1 : 1;
      pending.value = value;
      if (value === null || pending.count < repeats) return null;
      const event = {time:pending.time,value};
      pending = null;
      return event;
    }

    return {listen,identify};
  }

  function tracker(sampleRate,fftSize) {
    const {listen,identify} = createAttackTracker(sampleRate,fftSize,{minimumAge:0.13,repeats:3,riseRatio:2.2});
    return {listen,identify(time,chord) {
      const match = identify(time,chord);
      return match && {time:match.time,chord:match.value};
    }};
  }

  return {sets,presets,beats,minTempo,maxTempo,tail,defaultTempo,score,tracker,createAttackTracker};
})();
