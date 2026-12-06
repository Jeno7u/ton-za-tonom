"use strict";

window.ChordListener = (() => {
  const first = 38, last = 78;
  const frequency = midi => 440 * 2 ** ((midi - 69) / 12);
  const shapes = Object.keys(Guitar.shapes).map(name => {
    const pitches = Guitar.positions(name).map(Guitar.pitch);
    const classes = [...new Set(pitches.map(Music.pc))];
    const voices = classes.map(pc => pitches.filter(midi => Music.pc(midi) === pc));
    const high = Math.max(...pitches);
    const foreign = Array.from({length:high-first+1}, (_,i) => first+i).filter(midi => !classes.includes(Music.pc(midi)));
    return {name, pitches, voices, high, foreign, bass:pitches[0]};
  });

  function create(sampleRate, fftSize) {
    const binHz = sampleRate / fftSize;
    const begin = Math.max(2, Math.floor(frequency(first - 0.5) / binHz));
    const end = Math.ceil(frequency(last + 0.5) / binHz);
    const peaks = new Float64Array(last + 1);
    const notes = new Float64Array(last + 1);
    const cumulative = new Float64Array(last + 1);
    return spectrum => {
      peaks.fill(0);
      let strongest = 0;
      for (let bin = begin; bin <= end; bin++) {
        const left = spectrum[bin-1], center = spectrum[bin], right = spectrum[bin+1];
        if (center < -76 || !Number.isFinite(center) || center <= left || center < right) continue;
        // Interpolate the peak in decibels before mapping it to a semitone.
        const offset = Number.isFinite(left + right) ? 0.5 * (left - right) / (left - 2*center + right) : 0;
        const pitch = 69 + 12 * Math.log2((bin + offset) * binHz / 440);
        const midi = Math.round(pitch);
        if (midi < first || midi > last || Math.abs(midi - pitch) > 0.38) continue;
        const amplitude = 10 ** (center / 20);
        peaks[midi] = Math.max(peaks[midi],amplitude);
        strongest = Math.max(strongest,amplitude);
      }
      if (!strongest) return null;

      let total = 0;
      for (let midi = first; midi <= last; midi++) {
        // Suppress upper partials of already observed lower string fundamentals.
        const partial = (peaks[midi-12] || 0) * 0.48 + (peaks[midi-19] || 0) * 0.34
          + (peaks[midi-24] || 0) * 0.15 + (peaks[midi-28] || 0) * 0.19;
        const level = (peaks[midi] - partial) / strongest;
        notes[midi] = level > 0.10 ? Math.sqrt(level) : 0;
        total += notes[midi];
        cumulative[midi] = total;
      }

      let best = null, bestScore = 0, runnerUp = 0;
      for (const shape of shapes) {
        if (shape.foreign.some(midi => notes[midi] > 0.58)) continue;
        const strengths = shape.voices.map(group => Math.max(...group.map(p => notes[p])));
        if (Math.min(...strengths) < 0.34) continue;
        const covered = shape.pitches.reduce((sum,midi) => sum + notes[midi],0);
        // Peaks beyond the highest string are mainly residual overtones.
        const inRegister = cumulative[shape.high];
        const fit = covered / (inRegister + 0.28 * (total - inRegister));
        if (fit < 0.69) continue;
        const score = fit + 0.12 * Math.min(...strengths) + 0.06 * notes[shape.bass];
        if (score > bestScore) {
          runnerUp = bestScore;
          bestScore = score;
          best = shape.name;
        } else runnerUp = Math.max(runnerUp,score);
      }
      return bestScore - runnerUp > 0.07 ? best : null;
    };
  }
  return {create};
})();
