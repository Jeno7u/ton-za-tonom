"use strict";

const Staff = (() => {
  const scale = [0,2,4,5,7,9,11];
  const letters = "CDEFGAB";
  const trebleE = 4*7+2;
  const schoolNames = "До Ре Ми Фа Соль Ля Си".split(" ");
  const keySigns = {
    C:[],G:[["F","♯",8]],D:[["F","♯",8],["C","♯",5]],A:[["F","♯",8],["C","♯",5],["G","♯",9]],
    E:[["F","♯",8],["C","♯",5],["G","♯",9],["D","♯",6]],
    F:[["B","♭",4]],Bb:[["B","♭",4],["E","♭",7]],
  };
  const measureLength = piece => piece.meter * 4/(piece.unit ?? 4);
  const durations = {0.25:"шестнадцатая",0.5:"восьмая",0.75:"восьмая с точкой",1:"четверть",1.5:"четверть с точкой",2:"половинная",3:"половинная с точкой",4:"целая"};

  const note = (line, beats=1, mark="", tie=false) => ({line,beats,mark,tie});
  const rest = beats => ({line:null,beats});
  const score = (bars, meter=4, key="C") => ({bars,meter,key});
  const figure = (...events) => score([events],0);
  const chord = (lines,beats=1) => ({...note(lines[0],beats),tones:lines.slice(1)});
  const triplet = line => ({...note(line,1/3),value:0.5,tuplet:3});
  const valueOf = event => event.value ?? ({0.75:0.5,1.5:1,3:2}[event.beats] ?? event.beats);
  const clock = (piece,bpm) => {
    const compound = piece.unit === 8 && piece.meter >= 6 && piece.meter % 3 === 0;
    const unit = compound ? 1.5 : 4/(piece.unit || 4);
    return {beat:60/bpm/unit,pulse:60/bpm,meter:piece.meter ? measureLength(piece)/unit : 4};
  };

  function timeline(piece) {
    let at = 0;
    let index = 0;
    let last;
    const voice = piece.bars.flatMap((bar,measure) => {
      const altered = new Map();
      let count = 0;
      return bar.map(event => {
        const {line,beats,mark} = event;
        const absolute = trebleE + line;
        const letter = absolute % 7;
        if (mark) altered.set(line, mark === "♯" ? 1 : mark === "♭" ? -1 : 0);
        const accidental = altered.get(line) ?? (keySigns[piece.key]?.find(([name]) => name === letters[letter])?.[1] === "♯" ? 1 : keySigns[piece.key]?.some(([name]) => name === letters[letter]) ? -1 : 0);
        const previous = last;
        const tiedFrom = Boolean(line !== null && previous?.tie && previous.line === line && !mark);
        const change = tiedFrom ? previous.accidental : accidental;
        const octave = Math.floor(absolute / 7);
        const pitch = line === null ? null : 12*octave + scale[letter] + change;
        const pitches = line === null ? [] : [pitch,...(event.tones ?? []).map(tone => {
          const absoluteTone = trebleE+tone;
          const letterTone = absoluteTone%7;
          const keyMark = keySigns[piece.key]?.find(([name]) => name === letters[letterTone])?.[1];
          return 12*Math.floor(absoluteTone/7)+scale[letterTone]+(altered.get(tone) ?? (keyMark === "♯" ? 1 : keyMark === "♭" ? -1 : 0));
        })];
        const result = {...event,index:index++,at,measure,count,pitch,pitches,tiedFrom,accidental:change,voice:0,
          name:line === null ? "" : letters[letter] + (change === 1 ? "♯" : change === -1 ? "♭" : ""),
          school:line === null ? "" : schoolNames[letter] + (change === 1 ? "♯" : change === -1 ? "♭" : ""),
          written:line === null ? "" : letters[letter] + (change === 1 ? "♯" : change === -1 ? "♭" : "") + octave};
        at += beats;
        count += beats;
        last = result;
        return result;
      });
    });
    if (!piece.bassBars) return voice;
    const bass = timeline({...piece,bars:piece.bassBars,bassBars:undefined}).map(event => ({...event,index:event.index+index,voice:1}));
    return [...voice,...bass].sort((a,b) => a.at-b.at || a.voice-b.voice);
  }

  function performance(piece) {
    const entries = timeline(piece);
    const order = piece.order ?? piece.bars.map((_,i) => i);
    let at = 0;
    return order.flatMap((measure,pass) => {
      const bar = entries.filter(event => event.measure === measure);
      const result = bar.map(event => ({...event,at:at+event.count,pass}));
      at += piece.bars[measure].reduce((sum,event) => sum+event.beats,0);
      return result;
    });
  }

  function fragment(piece,first=0,last=piece.bars.length) {
    const whole = first === 0 && last === piece.bars.length;
    return {...piece,bars:piece.bars.slice(first,last),bassBars:piece.bassBars?.slice(first,last),
      order:whole ? piece.order : undefined,repeat:whole ? piece.repeat : undefined,pickup:first === 0 && piece.pickup,
      labels:piece.labels?.filter(label=>label.bar>=first && label.bar<last).map(label=>({...label,bar:label.bar-first}))};
  }

  function positions(pitch, first=0, last=4) {
    return Music.openStrings.flatMap((open,i) => pitch-open >= first && pitch-open <= last ? [{string:i+1,fret:pitch-open}] : [])
      .sort((a,b) => a.fret-b.fret || a.string-b.string);
  }

  function positionText(pitch, first=0, last=4, requestedString) {
    const address = positions(pitch,first,last).find(position=>!requestedString || position.string===requestedString) ?? positions(pitch,0,19).find(position=>!requestedString || position.string===requestedString);
    if (!address) return "вне показанного диапазона";
    const {string,fret} = address;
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
    const short = beats <= 0.75;
    const path = short ? "M-3 -5C2 -2 6 -4 7 -8L1 10" : "M-1 -13L5 -5L-2 2L5 9Q-6 7 -1 15";
    return `<g transform="translate(${x} 52)"><path d="${path}" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/>${short ? '<circle cx="-4" cy="-6" r="2.6" stroke="none"/>' : ""}${beats === .25 ? '<path d="M-5 2C0 5 4 3 5 -1" fill="none" stroke-width="2"/><circle cx="-6" cy="1" r="2.6" stroke="none"/>' : ""}${beats === 1.5 || beats === .75 ? '<circle cx="12" cy="0" r="1.7" stroke="none"/>' : ""}</g>`;
  }

  function noteGlyph(event) {
    const {x,line,mark,beats,stem,beam} = event;
    if (line === null) return restGlyph(x,beats);
    const value = valueOf(event);
    const lines = [line,...(event.tones ?? [])];
    const y = yOf(line);
    let ledger = "";
    if (Math.min(...lines) <= -2) for (let l=-2; l>=Math.min(...lines); l-=2) ledger += strokeLine(x-10,yOf(l),x+10,yOf(l));
    if (Math.max(...lines) >= 10) for (let l=10; l<=Math.max(...lines); l+=2) ledger += strokeLine(x-10,yOf(l),x+10,yOf(l));
    const stemX = x + (stem ? 5.5 : -5.5);
    const tip = event.tip ?? (stem ? yOf(Math.max(...lines))-1 : yOf(Math.min(...lines))+1)+(stem ? -1 : 1)*(value === .25 ? 34 : 28);
    const flag = value <= 0.5 && !beam ? Array.from({length:value === 0.25 ? 2 : 1},(_,i) =>
      `<path d="M${stemX} ${tip+i*(stem ? 8 : -8)}c${stem ? "3 6 13 9 10 20c0 -7 -8 -9 -10 -12" : "3 -6 13 -9 10 -20c0 7 -8 9 -10 12"}Z" stroke="none"/>`).join("") : "";
    const dotY = line % 2 === 0 ? y-5 : y;
    return `${ledger}${mark ? `<text class="staff-accidental" x="${x-17}" y="${y+6}" stroke="none">${mark}</text>` : ""}
      ${lines.map(tone => `<ellipse cx="${x}" cy="${yOf(tone)}" rx="${value === 4 ? 7 : 6}" ry="3.85" transform="rotate(-16 ${x} ${yOf(tone)})" fill="${value >= 2 ? "var(--staff-paper)" : "currentColor"}" stroke-width="1.5"/>`).join("")}
      ${value < 4 ? strokeLine(stemX,stem ? yOf(Math.min(...lines)) : yOf(Math.max(...lines)),stemX,tip,1.55) : ""}${flag}${beats === .75 || beats === 1.5 || beats === 3 ? `<circle cx="${x+12}" cy="${dotY}" r="1.7" stroke="none"/>` : ""}
      ${event.finger !== undefined ? `<text class="staff-finger" x="${x+10}" y="${y-10}" stroke="none">${event.finger}</text>` : ""}
      ${event.string ? `<circle cx="${x-13}" cy="${y+17}" r="6" fill="var(--staff-paper)" stroke-width=".8"/><text class="staff-string" x="${x-13}" y="${y+20}" text-anchor="middle" stroke="none">${event.string}</text>` : ""}
      ${event.articulation === "staccato" ? `<circle cx="${x}" cy="${y+(stem ? 10 : -10)}" r="1.7" stroke="none"/>` : ""}
      ${event.articulation === "accent" ? `<path d="M${x-5} ${y+(stem ? 12 : -16)}l10 3l-10 3" fill="none" stroke-width="1.3"/>` : ""}`;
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
      const signatures = keySigns[piece.key] ?? [];
      const lead = (43+signatures.length*13) + (first === 0 && piece.meter ? 21 : 0);
      const barWidth = Math.max(180,...piece.bars.slice(first,first+count).map(bar => bar.length*28));
      const end = lead+count*barWidth;
      const length = end+12;
      const layout = [];
      const beams = [];
      for (let measure=first; measure<first+count; measure++) {
        const bar = subset.filter(event => event.measure === measure);
        const room = barWidth - 27;
        const left = lead + (measure-first)*barWidth;
        const span = piece.bars[measure].reduce((sum,event) => sum+event.beats,0);
        const counts = [...new Set(bar.map(event => event.count))].sort((a,b) => a-b);
        const placed = bar.map(event => ({
          ...event, x:left+20+room*(0.62*event.count/span+0.38*counts.indexOf(event.count)/counts.length), stem:piece.bassBars ? event.voice === 0 : event.line < 4,
        }));
        const pulseLength = piece.unit === 8 ? 1.5 : 4/(piece.unit || 4);
        for (const voice of [0,1]) {
        const part = placed.filter(event => event.voice === voice);
        for (let i=0;i<part.length;) {
          const firstNote = part[i];
          let endNote = i+1;
          if (piece.meter && firstNote.line !== null && valueOf(firstNote) <= 0.5) {
            while (endNote < part.length && part[endNote].line !== null
              && valueOf(part[endNote]) <= .5 && Boolean(part[endNote].tuplet) === Boolean(firstNote.tuplet)
              && Math.floor((part[endNote].count+1e-8)/pulseLength) === Math.floor((firstNote.count+1e-8)/pulseLength)) endNote++;
          }
          if (endNote-i > 1) {
            const group = part.slice(i,endNote);
            const up = piece.bassBars ? voice === 0 : group.reduce((sum,note) => sum+note.line,0)/group.length < 4;
            const tip = up ? Math.min(...group.map(note => yOf(note.line)))-25 : Math.max(...group.map(note => yOf(note.line)))+25;
            for (const note of group) Object.assign(note,{stem:up,beam:true,tip});
            const offset = up ? 5.5 : -5.5;
            beams.push(strokeLine(firstNote.x+offset,tip,group.at(-1).x+offset,tip,3.8));
            for (let j=0;j<group.length;j++) if (valueOf(group[j]) === .25) {
              const next = group[j+1];
              const previous = group[j-1];
              if (next && valueOf(next) === .25) beams.push(strokeLine(group[j].x+offset,tip+(up ? 6 : -6),next.x+offset,tip+(up ? 6 : -6),3.1));
              else if (!previous || valueOf(previous) !== .25) beams.push(strokeLine(group[j].x+offset,tip+(up ? 6 : -6),group[j].x+offset+(j ? -9 : 9),tip+(up ? 6 : -6),3.1));
            }
            if (firstNote.tuplet) beams.push(`<text class="staff-tuplet" x="${(firstNote.x+group.at(-1).x)/2}" y="${tip+(up ? -6 : 15)}" text-anchor="middle" stroke="none">3</text>`);
          }
          i = endNote;
        }
        }
        layout.push(...placed);
      }
      const ties = layout.map((event,i) => {
        const next = layout.slice(i+1).find(note => note.voice === event.voice);
        const fromPrevious = !layout.slice(0,i).some(note => note.voice === event.voice) && event.tiedFrom;
        if (!event.tie && !event.slur && !fromPrevious) return "";
        const y = yOf(event.line) + (event.stem ? 9 : -9);
        const from = fromPrevious ? lead+1 : event.x+7;
        const to = fromPrevious ? event.x-7 : next ? next.x-7 : end-3;
        const bend = y+(event.stem ? 8 : -8);
        return `<path d="M${from} ${y}Q${(from+to)/2} ${bend} ${to} ${y}" fill="none" stroke-width="1.35"/>`;
      }).join("");
      const edges = Array.from({length:count},(_,i) => strokeLine(lead+barWidth*(i+1),32,lead+barWidth*(i+1),72,i+1===count && first+count===piece.bars.length ? 2 : 1)).join("");
      const repeats = piece.repeat ? [piece.repeat[0],piece.repeat[1]+1].filter(bar => bar === piece.repeat[0] ? bar >= first && bar < first+count : bar > first && bar <= first+count).map(bar => {
        const start = bar === piece.repeat[0];
        const x = lead+barWidth*(bar-first);
        const dot = start ? x+10 : x-10;
        return strokeLine(x,32,x,72,2.4)+strokeLine(x+(start ? 4 : -4),32,x+(start ? 4 : -4),72)+`<circle cx="${dot}" cy="47" r="1.7" stroke="none"/><circle cx="${dot}" cy="57" r="1.7" stroke="none"/>`;
      }).join("") : "";
      const meterLabel = piece.meter ? "Размер "+piece.meter+"/"+(piece.unit ?? 4)+". "+(piece.pickup && !first ? "Затакт. " : "С такта "+(first+(piece.startBar ?? 0)+(piece.pickup ? 0 : 1))+". ") : "";
      const keyLabel = signatures.length ? "Знаки при ключе "+signatures.map(([letter,mark]) => letter+mark).join(", ")+". " : "";
      const accessible = subset.map(event => event.line === null ? "пауза, "+durations[event.beats] : [[event.line,...(event.tones ?? [])].map(location).join(" и "),event.tuplet ? "триольная восьмая" : durations[event.beats],event.mark,event.tie ? "лига" : "",event.slur ? "легато" : ""].filter(Boolean).join(" ")).join("; ");
      const rowsOfStaff = [32,42,52,62,72].map(y => strokeLine(8,y,end,y)).join("");
      const top = Math.min(0,...layout.filter(event => event.line !== null).map(event => yOf(Math.max(event.line,...(event.tones ?? [])))-(event.stem ? 44 : 15)),piece.labels?.length ? -15 : 0);
      const bottom = Math.max(120,...layout.filter(event => event.line !== null).map(event => yOf(Math.min(event.line,...(event.tones ?? [])))+(event.stem ? 24 : 38)));
      rows.push(`<div class="staff-system"><svg viewBox="0 ${top} ${length} ${bottom-top}" role="img" aria-label="Нотный стан. ${meterLabel}${keyLabel}${accessible}">
        <g class="staff-lines">${rowsOfStaff}${edges}${piece.meter && first+count===piece.bars.length ? strokeLine(end-4,32,end-4,72,.9) : ""}${piece.meter && piece.bars.length > 2 ? `<text class="staff-bar-number" x="8" y="24" stroke="none">${first+(piece.startBar ?? 0)+(piece.pickup ? 0 : 1)}</text>` : ""}</g>
        <g class="staff-ink">${clef()}${signatures.map(([,mark,line],i) => `<text class="staff-accidental" x="${38+i*13}" y="${yOf(line)+6}" stroke="none">${mark}</text>`).join("")}
          ${first === 0 && piece.meter ? `<g class="staff-meter" transform="translate(${lead-17} 0)" stroke="none"><text y="50">${piece.meter}</text><text y="71">${piece.unit ?? 4}</text></g>` : ""}
          ${layout.map(event => `<g ${player ? `data-score-event="${event.index}"` : ""} class="${event.index === picked ? "staff-picked" : ""}">${noteGlyph(event)}</g>`).join("")}
          ${beams.join("")}${ties}${repeats}
          ${(piece.labels ?? []).filter(label => label.bar >= first && label.bar < first+count).map(label => `<text class="staff-expression" x="${lead+(label.bar-first)*barWidth+18}" y="-5" stroke="none">${label.text}</text>`).join("")}
        </g></svg></div>`);
    }
    return `<div class="staff-score ${piece.bars.length===1 ? "staff-short" : ""}">${rows.join("")}</div>`;
  }

  function schedule(piece, secondsPerBeat) {
    const notes = [];
    let total = 0;
    const voices = new Map();
    for (const event of performance(piece)) {
      total = Math.max(total,event.at + event.beats);
      if (event.pitch === null) continue;
      const previous = voices.get(event.voice);
      if (event.tiedFrom && previous?.pitch === event.pitch && Math.abs(previous.offset+previous.length-event.at*secondsPerBeat)<1e-7) previous.length += event.beats*secondsPerBeat;
      else for (const pitch of event.pitches) {
        const sound = {pitch,offset:event.at*secondsPerBeat,length:event.beats*secondsPerBeat*(event.articulation === "staccato" ? .5 : 1)};
        notes.push(sound);
        voices.set(event.voice,sound);
      }
    }
    return {notes,duration:total*secondsPerBeat};
  }

  return {note,rest,score,figure,chord,triplet,timeline,performance,fragment,clock,positions,positionText,render,schedule,durations,measureLength};
})();
