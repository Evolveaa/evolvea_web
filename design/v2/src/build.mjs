import fs from "node:fs";
import path from "node:path";
import { sprite, SPHERE_SYMBOLS } from "./parts.mjs";
import * as S from "./screens.mjs";

const HERE = path.dirname(new URL(import.meta.url).pathname);
const OUT = path.join(HERE, "..", "mockup.html");
const FONTS = "/Users/stefanec/STU_FIIT/Projects/evolvea_web/.claude/worktrees/novy-dizajn/styles/ds/fonts/";
const b64 = (f) => fs.readFileSync(FONTS + f).toString("base64");
const LATIN = "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD";
const EXT = "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF";
const fontCss = `
@font-face{font-family:"Inter";font-style:normal;font-weight:100 900;font-display:block;src:url(data:font/woff2;base64,${b64("inter-latin-wght-normal.woff2")}) format("woff2");unicode-range:${LATIN}}
@font-face{font-family:"Inter";font-style:normal;font-weight:100 900;font-display:block;src:url(data:font/woff2;base64,${b64("inter-latin-ext-wght-normal.woff2")}) format("woff2");unicode-range:${EXT}}
@font-face{font-family:"Fraunces";font-style:normal;font-weight:100 900;font-display:block;src:url(data:font/woff2;base64,${b64("fraunces-latin-opsz-normal.woff2")}) format("woff2");unicode-range:${LATIN}}
@font-face{font-family:"Fraunces";font-style:normal;font-weight:100 900;font-display:block;src:url(data:font/woff2;base64,${b64("fraunces-latin-ext-opsz-normal.woff2")}) format("woff2");unicode-range:${EXT}}
`;
const css = fs.readFileSync(path.join(HERE, "style.css"), "utf8");

const FRAMES = [
  ["onb", "01", "Onboarding · krok 1", "Ikona aplikácie v guli: dve deti, žiarovka, jantárová synapsia. Na desktope plávajú skutočné karty produktu.", S.onboarding()],
  ["home", "02", "Cvičenia", "Pokračovať s tlačami vlastných obrázkov, logopédka v jednej vete, 20 rozhovorov s vlastnými obálkami.", S.home()],
  ["detail", "03", "Detail · Čo sem nepatrí?", "Tlače obrázkov, tri fakty, tlačidlo nad zlomom, autori s rokom.", S.detail()],
  ["player", "04", "Rozhovor · otázka po výbere", "Neutrálna karta Povedzte, úroveň len v malej značke. Obrázok pre dieťa veľký, na desktope celá ľavá polovica.", S.player()],
  ["progress", "05", "Pokrok", "Guľa so svetlými bodmi, mapa bez prázdnych políčok, tri rovnaké dlaždice úrovní.", S.progress()],
  ["empty", "06", "Pokrok · prázdny", "Jantárové semienko, bez bodov a bez známok, tichý náhľad mapy.", S.progressEmpty()],
  ["method", "07", "O metóde", "Rozhovor, nie test. Štyri kroky ako piktogramy, autori s rokom.", S.method()],
  ["profile", "08", "Profil", "Dieťa ako postavička z ikony, logopédka, tri dlaždice súkromia, nahrávanie vypnuté.", S.profile()],
];
const ROWS = [
  ["onb", "light"], ["home", "light"], ["home", "dark"], ["detail", "light"], ["player", "light"],
  ["progress", "light"], ["empty", "light"], ["method", "light"], ["profile", "light"], ["player", "dark"], ["progress", "dark"],
];

const templates = FRAMES.map(([id, , , , html]) => `<template id="t-${id}">${html}</template>`).join("\n");
const meta = JSON.stringify(Object.fromEntries(FRAMES.map(([id, no, title, note]) => [id, { no, title, note }])));

const html = `<!DOCTYPE html>
<html lang="sk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Evolvea · Design v2 · mockup</title>
<style>${fontCss}${css}</style></head>
<body>
${sprite(SPHERE_SYMBOLS)}
${templates}
<div id="root"></div>
<script>
const META = ${meta};
const ROWS = ${JSON.stringify(ROWS)};
const q = new URLSearchParams(location.search);
const root = document.getElementById('root');
function dev(id, v, theme){
  const d = document.createElement('div');
  d.className = 'dev ' + v; d.dataset.theme = theme;
  const ev = document.createElement('div'); ev.className = 'ev';
  ev.appendChild(document.getElementById('t-' + id).content.cloneNode(true));
  d.appendChild(ev); return d;
}
if (q.get('f')) {
  document.body.className = 'single';
  const t = q.get('t') || 'light';
  document.body.dataset.theme = t;
  root.appendChild(dev(q.get('f'), q.get('v') || 'm', t));
} else {
  document.body.className = 'board';
  root.innerHTML = '<div class="intro"><h1>Evolvea · Design v2</h1><p>Pokojná redakčná typografia Fraunces a podklad #FAFAF8 z úvodnej stránky, modrá ikony ako jediná akčná farba, statická guľa v značkových momentoch, päť tlmených oblastí s vlastnými obálkami. Každá obrazovka je jedno HTML v šírke 390 a 1440 px.</p></div>';
  for (const [id, theme] of ROWS) {
    const m = META[id];
    const s = document.createElement('section'); s.className = 'frame';
    s.innerHTML = '<div class="flabel"><span class="no">' + m.no + '</span><h2>' + m.title + (theme === 'dark' ? ' · tmavá téma' : '') + '</h2><p>' + m.note + '</p></div>';
    const ds = document.createElement('div'); ds.className = 'devs';
    ds.appendChild(dev(id, 'm', theme)); ds.appendChild(dev(id, 'd', theme));
    s.appendChild(ds); root.appendChild(s);
  }
}
</script>
</body></html>`;
fs.writeFileSync(OUT, html);
console.log("wrote", OUT, (html.length / 1024).toFixed(0) + " KB");
