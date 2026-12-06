"use strict";

window.Guitar = (() => {
  const shapes = {
    Em: { frets:[0,2,2,0,0,0], tip:"Зажми пятую и четвёртую струны на втором ладу. Остальные струны открыты." },
    Am: { frets:[null,0,2,2,1,0], tip:"Начинай с пятой струны. На второй струне первый лад, на четвёртой и третьей — второй." },
    C: { frets:[null,3,2,0,1,0], tip:"Начинай с пятой струны на третьем ладу. Первая и третья открыты." },
    G: { frets:[3,2,0,0,0,3], tip:"Возьми третий лад на шестой и первой струнах, второй — на пятой." },
    D: { frets:[null,null,0,2,3,2], tip:"Начинай с открытой четвёртой. На третьей и первой струнах второй лад, на второй — третий." },
    E: { frets:[0,2,2,1,0,0], tip:"Аппликатура как у Em, но добавь первый лад на третьей струне." },
    A: { frets:[null,0,2,2,2,0], tip:"Начинай с открытой пятой. Возьми второй лад на четвёртой, третьей и второй." },
    Dm: { frets:[null,null,0,2,3,1], tip:"Начинай с открытой четвёртой. На первой струне первый лад, на третьей — второй, на второй — третий." },
  };

  const positions = name => shapes[name].frets.flatMap((fret,index) => fret === null ? [] : [(5 - index) + ":" + fret]);
  const pitch = position => {
    const [string,fret] = position.split(":").map(Number);
    return Music.openStrings[string] + fret;
  };
  function selectString(selected, position) {
    const string = position.split(":")[0];
    const withoutString = selected.filter(mark => mark.split(":")[0] !== string);
    return selected.includes(position) ? withoutString : [...withoutString,position];
  }
  function matches(selected, name) {
    const target = positions(name);
    return selected.length === target.length && target.every(mark => selected.includes(mark));
  }

  return { shapes, positions, pitch, selectString, matches };
})();
