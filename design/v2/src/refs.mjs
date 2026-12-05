import fs from "node:fs";
import { sphereInner, GLYPHS, brandPanel } from "./parts.mjs";
const OUT = new URL("../ref/", import.meta.url).pathname;

// 1. Generated cover (cv-17 Rozbitý hrnček, area Pocity), light theme values.
const tint = "#F5E3E6", ink = "#893A50", mark = "#C06A82";
const sliver = sphereInner({ N: 240, rotY: 1.6, tilt: -0.5, rScale: 1.5 });
let dots = "";
for (let y = 6; y < 300; y += 12) for (let x = 6; x < 400; x += 12) dots += `<circle cx="${x}" cy="${y}" r="1.25"/>`;
const cover = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="400" height="300">
<!-- Evolvea cover mark reference. Style: area tint ground, dot field fading from top-left,
     sphere sliver in area mark, monoline drawing (48 grid, stroke 1.45, round) in area ink,
     exactly ONE fill touch in area mark at 30 %. No faces, no text, no gradients on the drawing. -->
<defs>
  <radialGradient id="fade" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="scale(480 270)"><stop offset="0" stop-color="#fff"/><stop offset=".62" stop-color="#fff" stop-opacity="0"/></radialGradient>
  <mask id="m"><rect width="400" height="300" fill="url(#fade)"/></mask>
  <clipPath id="c"><rect width="400" height="300" rx="20"/></clipPath>
</defs>
<g clip-path="url(#c)">
  <rect width="400" height="300" fill="${tint}"/>
  <g fill="${mark}" fill-opacity=".42" mask="url(#m)">${dots}</g>
  <g transform="translate(136 76) scale(1.84)" fill="${mark}" fill-opacity=".85">${sliver}</g>
  <g transform="translate(108 58) scale(3.83)" fill="none" stroke="${ink}" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">
    ${GLYPHS[17].replace(/class="f"/, `fill="${mark}" fill-opacity=".3" stroke="none"`)}
  </g>
</g></svg>`;
fs.writeFileSync(OUT + "cover-cv17-rozbity-hrncek.svg", cover);

// 2. Brand composition (onboarding, wrap-up, empty states with figures)
const panel = brandPanel()
  .replace('<svg class="bpanel-art" viewBox="0 0 1024 1024" preserveAspectRatio="xMidYMid slice" aria-hidden="true">',
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
<!-- Evolvea brand composition reference: app-icon geometry only (two cream children #FBFAF6,
     amber bulb #F4C25A) inside the static white dot sphere, amber synapse cluster above the bulb,
     on the icon blue field. Never animated; never shown inside the player. -->
<defs><radialGradient id="bg" cx="50%" cy="48%" r="72%"><stop offset="0" stop-color="#3A7FBD"/><stop offset=".62" stop-color="#23649F"/><stop offset="1" stop-color="#1D5587"/></radialGradient></defs>
<rect width="1024" height="1024" rx="72" fill="url(#bg)"/>`);
fs.writeFileSync(OUT + "brand-panel.svg", panel);

// 3. Child avatar (profile, rail, switcher) from icon geometry
const avatar = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="200" height="200">
<!-- Evolvea child avatar reference: one cream child from the app icon (head circle + rounded body,
     no face, no hair) on a field colour, amber spark top-right. Variants change ONLY the field
     colour (icon blue #23649F, or an area ink) and the spark position. Always clipped to a circle. -->
<defs><clipPath id="r"><circle cx="50" cy="50" r="50"/></clipPath></defs>
<g clip-path="url(#r)">
  <rect width="100" height="100" fill="#23649F"/>
  <circle cx="50" cy="45" r="17" fill="#FBFAF6"/>
  <path d="M22 104C22 80 35 69 50 69s28 11 28 35z" fill="#FBFAF6"/>
  <circle cx="71" cy="28" r="6" fill="#F4C25A"/>
  <path d="M71 16.5v-3M81.5 22l2.4-1.6M60.5 22l-2.4-1.6" stroke="#F4C25A" stroke-width="2.6" stroke-linecap="round"/>
</g></svg>`;
fs.writeFileSync(OUT + "avatar-child.svg", avatar);
console.log("refs ok");
