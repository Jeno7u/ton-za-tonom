"use strict";

function readingCanCheck(lesson) {
  return !lesson.sample.bars.some(bar=>bar.some(event=>event.tones?.length));
}

const ReadingGenerator = (() => {
  const levels = [
    ["anchors","Первые мелодии · верхние струны"],
    ["strings","Шесть струн · четверти и половинные"],
    ["rhythm","Паузы, восьмые и пунктир"],
    ["position","V позиция · восьмые и триоли"]
  ];
  function generate(level="anchors",key="C",random=Math.random) {
    if (!levels.some(([value])=>value===level)) level="anchors";
    if (!["C","G","F","D","A","Bb"].includes(key)) key="C";
    const position=level==="position" ? [5,8] : [0,4];
    const range=level==="anchors" ? [2,3,4,5,6,7,8,9] : level==="position" ? [5,6,7,8,9,10,11] : Array.from({length:17},(_,i)=>i-7);
    const candidates=range.filter(line=>Staff.positions(Staff.timeline(Staff.score([[Staff.note(line)]],0,key))[0].pitch,...position).length);
    const patterns=level==="anchors" || level==="strings" ? [[1,1,1,1],[2,1,1],[1,1,2],[2,2]] :
      level==="rhythm" ? [[.5,.5,1,1,1],[1,1.5,.5,1],[.75,.25,1,2],[1,.5,.5,2]] :
      [[1/3,1/3,1/3,1,2],[.5,.5,1,.5,.5,1],[1,.5,.5,2],[1,1,1,1]];
    const choose=list=>list[Math.min(list.length-1,Math.floor(random()*list.length))];
    let index=Math.floor(candidates.length/2);
    const bars=Array.from({length:level==="anchors" ? 4 : 8},(_,bar)=>choose(patterns).map((beats,i)=>{
      index=Math.max(0,Math.min(candidates.length-1,index+choose([-2,-1,0,1,2])));
      if (level==="rhythm" && i>0 && beats===1 && random()<.2) return Staff.rest(beats);
      return Math.abs(beats-1/3)<1e-8 ? Staff.triplet(candidates[index]) : Staff.note(candidates[index],beats);
    }));
    return {sample:Staff.score(bars,4,key),position,title:"Новая фраза с листа",bpm:50};
  }
  return {levels,generate};
})();
