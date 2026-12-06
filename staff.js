"use strict";

const Staff = (() => {
  const scale = [0,2,4,5,7,9,11];
  const letters = "CDEFGAB";
  const trebleE = 4*7+2;
  const schoolNames = "До Ре Ми Фа Соль Ля Си".split(" ");
  const durations = {0.5:"восьмая",1:"четверть",1.5:"четверть с точкой",2:"половинная",3:"половинная с точкой",4:"целая"};

  const note = (line, beats=1, mark="", tie=false) => ({line,beats,mark,tie});
  const rest = beats => ({line:null,beats});
  const score = (bars, meter=4, key="C") => ({bars,meter,key});
  const figure = (...events) => score([events],0);

  function timeline(piece) {
    let at = 0;
    let index = 0;
    let last;
    return piece.bars.flatMap((bar,measure) => {
      const altered = new Map();
      let count = 0;
      return bar.map(event => {
        const {line,beats,mark} = event;
        const absolute = trebleE + line;
        const letter = absolute % 7;
        if (mark) altered.set(line, mark === "♯" ? 1 : mark === "♭" ? -1 : 0);
        const accidental = altered.get(line) ?? (piece.key === "G" && letter === 3 ? 1 : 0);
        const previous = last;
        const tiedFrom = Boolean(line !== null && previous?.tie && previous.line === line && !mark);
        const change = tiedFrom ? previous.accidental : accidental;
        const octave = Math.floor(absolute / 7);
        const pitch = line === null ? null : 12*octave + scale[letter] + change;
        const result = {...event,index:index++,at,measure,count,pitch,tiedFrom,accidental:change,
          name:line === null ? "" : letters[letter] + (change === 1 ? "♯" : change === -1 ? "♭" : ""),
          school:line === null ? "" : schoolNames[letter] + (change === 1 ? "♯" : change === -1 ? "♭" : ""),
          written:line === null ? "" : letters[letter] + (change === 1 ? "♯" : change === -1 ? "♭" : "") + octave};
        at += beats;
        count += beats;
        last = result;
        return result;
      });
    });
  }

  function positions(pitch) {
    return Music.openStrings.flatMap((open,i) => pitch-open >= 0 && pitch-open <= 4 ? [{string:i+1,fret:pitch-open}] : [])
      .sort((a,b) => a.fret-b.fret || a.string-b.string);
  }

  function positionText(pitch) {
    const {string,fret} = positions(pitch)[0];
    return fret === 0 ? "открытая "+string+"-я струна" : string+"-я струна, "+fret+"-й лад";
  }

  const yOf = line => 72 - line * 5;
  const strokeLine = (x1,y1,x2,y2,weight=1) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke-width="${weight}" fill="none"/>`;
  function clef() {
    return '<path d="M20 85C25 91 33 86 31 79L23 38C21 29 24 20 30 16C37 10 36 27 31 33C24 42 13 47 13 57C13 66 22 70 30 65C39 60 34 49 27 49C21 49 19 56 24 59" fill="none" stroke-width="2.15" stroke-linecap="round"/><circle cx="20" cy="84" r="3" stroke="none"/>';
  }
  function restGlyph(x,beats) {
    if (beats >= 2) {
      const y = beats === 4 ? 42 : 47;
      return `<rect x="${x-6}" y="${y}" width="12" height="5" stroke="none"/>${beats === 3 ? `<circle cx="${x+12}" cy="48" r="1.7" stroke="none"/>` : ""}`;
    }
    const path = beats === 0.5 ? "M-3 -5C2 -2 6 -4 7 -8L1 10" : "M-1 -13L5 -5L-2 2L5 9Q-6 7 -1 15";
    return `<g transform="translate(${x} 52)"><path d="${path}" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/>${beats === 0.5 ? '<circle cx="-4" cy="-6" r="2.6" stroke="none"/>' : ""}</g>`;
  }

  function noteGlyph(event) {
    const {x,line,mark,beats,stem,beam} = event;
    if (line === null) return restGlyph(x,beats);
    const y = yOf(line);
    let ledger = "";
    if (line <= -2) for (let l=-2; l>=line; l-=2) ledger += strokeLine(x-10,yOf(l),x+10,yOf(l));
    if (line >= 10) for (let l=10; l<=line; l+=2) ledger += strokeLine(x-10,yOf(l),x+10,yOf(l));
    const stemX = x + (stem ? 5.5 : -5.5);
    const tip = event.tip ?? y + (stem ? -29 : 29);
    const flag = beats === 0.5 && !beam ? `<path d="M${stemX} ${tip}c${stem ? "3 6 13 9 10 20c0 -7 -8 -9 -10 -12" : "3 -6 13 -9 10 -20c0 7 -8 9 -10 12"}Z" stroke="none"/>` : "";
    const dotY = line % 2 === 0 ? y-5 : y;
    return `${ledger}${mark ? `<text class="staff-accidental" x="${x-17}" y="${y+6}" stroke="none">${mark}</text>` : ""}
      <ellipse cx="${x}" cy="${y}" rx="${beats === 4 ? 7 : 6}" ry="3.85" transform="rotate(-16 ${x} ${y})" fill="${beats >= 2 ? "var(--staff-paper)" : "currentColor"}" stroke-width="1.5"/>
      ${beats < 4 ? strokeLine(stemX,y,stemX,tip,1.55) : ""}${flag}${beats === 1.5 || beats === 3 ? `<circle cx="${x+12}" cy="${dotY}" r="1.7" stroke="none"/>` : ""}`;
  }

  function location(line) {
    if (line < 0) return line % 2 === 0 ? "добавочная линейка снизу №"+(-line/2) : "промежуток снизу №"+Math.ceil(-line/2);
    if (line > 8) return line === 9 ? "над пятой линейкой" : "над станом";
    return line % 2 === 0 ? "линейка "+(line/2+1) : "промежуток "+Math.ceil(line/2);
  }

  function render(piece, {player=false, picked=-1}={}) {
    const entries = timeline(piece);
    const rows = [];
    for (let first=0; first<piece.bars.length; first+=2) {
      const count = Math.min(2,piece.bars.length-first);
      const subset = entries.filter(event => event.measure >= first && event.measure < first+count);
      const lead = (piece.key === "G" ? 57 : 43) + (first === 0 && piece.meter ? 21 : 0);
      const barWidth = count === 1 ? Math.max(168,piece.bars[first].length*34) : 180;
      const end = lead+count*barWidth;
      const length = end+12;
      const layout = [];
      const beams = [];
      for (let measure=first; measure<first+count; measure++) {
        const bar = subset.filter(event => event.measure === measure);
        const room = barWidth - 27;
        const left = lead + (measure-first)*barWidth;
        const span = piece.meter || bar.reduce((sum,event) => sum+event.beats,0);
        const placed = bar.map((event,j) => ({
          ...event, x:left+17+room*(0.62*event.count/span+0.38*j/bar.length), stem:event.line < 4,
        }));
        for (let i=1;i<placed.length;i++) {
          const a = placed[i-1], b = placed[i];
          if (a.line === null || b.line === null || a.beats !== 0.5 || b.beats !== 0.5 || a.count%1 || !piece.meter) continue;
          a.stem = b.stem = a.line+b.line < 8;
          a.beam = b.beam = true;
          const offset = a.stem ? 5.5 : -5.5;
          const stemTip = (a.stem ? Math.min(yOf(a.line),yOf(b.line))-25 : Math.max(yOf(a.line),yOf(b.line))+25);
          const slope = Math.max(-6,Math.min(6,(a.line-b.line)*3));
          a.tip = stemTip-slope/2;
          b.tip = stemTip+slope/2;
          beams.push(strokeLine(a.x+offset,a.tip,b.x+offset,b.tip,3.8));
        }
        layout.push(...placed);
      }
      const ties = layout.map((event,i) => {
        const next = layout[i+1];
        const fromPrevious = i === 0 && event.tiedFrom;
        if (!event.tie && !fromPrevious) return "";
        const y = yOf(event.line) + (event.stem ? 9 : -9);
        const from = fromPrevious ? lead+1 : event.x+7;
        const to = fromPrevious ? event.x-7 : next ? next.x-7 : end-3;
        const bend = y+(event.stem ? 8 : -8);
        return `<path d="M${from} ${y}Q${(from+to)/2} ${bend} ${to} ${y}" fill="none" stroke-width="1.35"/>`;
      }).join("");
      const edges = Array.from({length:count},(_,i) => strokeLine(lead+barWidth*(i+1),32,lead+barWidth*(i+1),72,i+1===count && first+count===piece.bars.length ? 2 : 1)).join("");
      const meterLabel = piece.meter ? "Размер "+piece.meter+"/4. С такта "+(first+1)+". " : "";
      const keyLabel = piece.key === "G" ? "Фа-диез при ключе. " : "";
      const accessible = subset.map(event => event.line === null ? "пауза, "+durations[event.beats] : [location(event.line),durations[event.beats],event.mark,event.tie ? "лига" : ""].filter(Boolean).join(" ")).join("; ");
      const rowsOfStaff = [32,42,52,62,72].map(y => strokeLine(8,y,end,y)).join("");
      rows.push(`<div class="staff-system"><svg viewBox="0 0 ${length} 120" role="img" aria-label="Нотный стан. ${meterLabel}${keyLabel}${accessible}">
        <g class="staff-lines">${rowsOfStaff}${edges}${piece.meter && first+count===piece.bars.length ? strokeLine(end-4,32,end-4,72,.9) : ""}${piece.meter && piece.bars.length > 2 ? `<text class="staff-bar-number" x="8" y="24" stroke="none">${first+1}</text>` : ""}</g>
        <g class="staff-ink">${clef()}${piece.key === "G" ? '<text class="staff-accidental" x="38" y="38" stroke="none">♯</text>' : ""}
          ${first === 0 && piece.meter ? `<g class="staff-meter" transform="translate(${lead-17} 0)" stroke="none"><text y="50">${piece.meter}</text><text y="71">4</text></g>` : ""}
          ${layout.map(event => `<g ${player ? `data-score-event="${event.index}"` : ""} class="${event.index === picked ? "staff-picked" : ""}">${noteGlyph(event)}</g>`).join("")}
          ${beams.join("")}${ties}
        </g></svg></div>`);
    }
    return `<div class="staff-score ${piece.bars.length===1 ? "staff-short" : ""}">${rows.join("")}</div>`;
  }

  function schedule(piece, secondsPerBeat) {
    const notes = [];
    let total = 0;
    for (const event of timeline(piece)) {
      total = event.at + event.beats;
      if (event.pitch === null) continue;
      if (event.tiedFrom && notes.length) notes.at(-1).length += event.beats*secondsPerBeat;
      else notes.push({pitch:event.pitch, offset:event.at*secondsPerBeat, length:event.beats*secondsPerBeat});
    }
    return {notes,duration:total*secondsPerBeat};
  }

  return {note,rest,score,figure,timeline,positions,positionText,render,schedule,durations};
})();
