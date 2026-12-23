// Draws the RailMind picture: its 50 simulated trains, one of them late, and what the four agents do about it.
// The corridors and the example come from github.com/TheCodeNotTakenT-T/railmind.
//
//   node art/railmind.mjs

import { writeFileSync } from 'node:fs';
import { at, both, r, write } from './type.mjs';

const STATIONS = {
  NDLS: [28.6415, 77.221], NZM: [28.5888, 77.2536], MTJ: [27.4925, 77.6744], GWL: [26.2155, 78.1878], JHS: [25.4484, 78.5562], BPL: [23.2684, 77.4106],
  ET: [22.6144, 77.785], KOTA: [25.2195, 75.8647], RTM: [23.3516, 75.0353], BRC: [22.3116, 73.1812], ST: [21.2046, 72.8406], BCT: [18.9696, 72.8193],
  CNB: [26.4536, 80.3514], ALD: [25.4448, 81.8432], DDU: [25.2818, 83.1232], PNBE: [25.6022, 85.1376], DHN: [23.7924, 86.4276], HWH: [22.5836, 88.3424],
  AGC: [27.1578, 77.9906], NGP: [21.1524, 79.0882], SC: [17.4344, 78.5016], MAS: [13.0827, 80.2707], CSTM: [18.94, 72.8354], PUNE: [18.5289, 73.8744],
  SUR: [17.6599, 75.9064], GTL: [15.1664, 77.3712], SBC: [12.9781, 77.5697], UMB: [30.3414, 76.8378], LDH: [30.9025, 75.8486], ASR: [31.634, 74.8723],
};
const CORRIDORS = [
  'NDLS NZM MTJ GWL JHS BPL ET KOTA RTM BRC ST BCT', 'NDLS CNB ALD DDU PNBE DHN HWH', 'NDLS AGC JHS ET NGP SC MAS', 'CSTM PUNE SUR SC GTL SBC', 'NDLS UMB LDH ASR',
].map((line) => line.split(' '));
const PER_CORRIDOR = 10;

const THEMES = {
  dark: { ink: '#f3f0e6', quiet: '#a39d8c', line: '#5b4c26', stop: '#8f7a45', train: '#ffd23f', late: '#ff6f61', held: '#ff9f43', paper: '#0d1117' },
  light: { ink: '#211d14', quiet: '#736a56', line: '#dccb9c', stop: '#a8945c', train: '#d99a00', late: '#cf2f24', held: '#dd6b10', paper: '#ffffff' },
};
const LAYOUTS = {
  wide: { w: 1200, h: 540, map: [78, 34, 25.2], label: 17, list: { x: 596, y: 96, gap: 112, name: 38, say: 20, dot: 9 } },
  narrow: { w: 720, h: 1040, map: [96, 30, 30.5], label: 23, list: { x: 74, y: 690, gap: 98, name: 42, say: 25, dot: 10 } },
};
const AGENTS = [
  ['Sentinel', '12301 is 25 min late at DDU junction', 'late'],
  ['Cascade', '3 trains behind it: +15, +10, +8 min', 'held'],
  ['Resolution', 'Platform 3 to 5. Hold 12302 for 8 min', 'train'],
  ['Communication', 'Drafts the SMS: Platform 5 at 14:17', 'train'],
];
const LOOP = 13; // seconds
const pct = (s) => `${r((s / LOOP) * 100)}%`;

function draw(layout, theme) {
  const { w, h, map: [left, top, k], label, list } = LAYOUTS[layout];
  const c = THEMES[theme];
  const spot = (code) => [left + (STATIONS[code][1] - 72.5) * 0.927 * k, top + (31.8 - STATIONS[code][0]) * k];
  const between = (a, b, t) => spot(a).map((v, i) => v + (spot(b)[i] - v) * t);

  const tracks = CORRIDORS.map((line, i) => `<path id="c${i}" d="M${line.map((s) => at(...spot(s))).join('L')}"/>`).join('');
  const stops = [...new Set(CORRIDORS.flat())].map((s) => `<circle cx="${r(spot(s)[0])}" cy="${r(spot(s)[1])}" r="${r(k * 0.11)}"/>`).join('');

  // The late train and the three behind it stand still. The other 46 keep moving.
  const held = [['ALD', 'DDU', 0.62], ['ALD', 'DDU', 0.14], ['CNB', 'ALD', 0.5]];
  const trains = CORRIDORS.flatMap((line, i) => Array.from({ length: PER_CORRIDOR - (line.includes('DDU') ? 1 + held.length : 0) }, (_, j) => {
    const time = 58 + ((i * 13 + j * 29) % 41);
    const back = j % 2 ? 'keyPoints="1;0" keyTimes="0;1" calcMode="linear" ' : '';
    return `<circle r="${r(k * 0.175)}"><animateMotion ${back}dur="${time}s" begin="-${r((time * (j + (j % 2 ? 0.8 : 0.35))) / 10)}s" repeatCount="indefinite"><mpath href="#c${i}"/></animateMotion></circle>`;
  }));
  const [lx, ly] = spot('DDU');

  const towns = [['NDLS', 'Delhi', 12, -10, 0], ['BCT', 'Mumbai', -4, 34, 0.5], ['HWH', 'Howrah', 0, 28, 0.62], ['MAS', 'Chennai', 13, 5, 0], ['SBC', 'Bengaluru', -10, 22, 0.8], ['ASR', 'Amritsar', 14, 4, 0]]
    .map(([code, name, dx, dy, anchor]) => write('mono', name, label, spot(code)[0] + (dx * label) / 17, spot(code)[1] + (dy * label) / 17, { anchor }).svg).join('');
  const here = write('mono', 'DDU', label, lx, ly - label * 0.95, { anchor: 0.5 });

  const rows = AGENTS.map(([name, says, tone], i) => {
    const y = list.y + i * list.gap;
    const next = i < AGENTS.length - 1 ? `<path stroke="${c.line}" stroke-width="3" d="M${at(list.x, y - list.name * 0.3 + list.dot * 2.1)}V${r(y + list.gap - list.name * 0.3 - list.dot * 2.1)}"/>` : '';
    return `${next}<circle cx="${list.x}" cy="${r(y - list.name * 0.3)}" r="${list.dot}" fill="none" stroke="${c.stop}" stroke-width="3"/>
<g class="w w${i}"><circle cx="${list.x}" cy="${r(y - list.name * 0.3)}" r="${list.dot + 1.5}" fill="${c[tone]}"/></g>
<g class="q q${i}"><g fill="${c.ink}">${write('title', name, list.name, list.x + list.dot * 3.4, y).svg}</g><g fill="${c.quiet}">${write('mono', says, list.say, list.x + list.dot * 3.4, y + list.say * 1.62).svg}</g></g>`;
  }).join('\n');

  const on = [1.6, 3.4, 5.6, 7.8];
  const off = 12;
  const light = (from, dim) => `0%,${pct(from)}{opacity:${dim}}${pct(from + 0.45)},${pct(off)}{opacity:1}${pct(off + 0.6)},to{opacity:${dim}}`;
  const turn = (from, tone) => `0%,${pct(from)}{fill:${c.train}}${pct(from + 0.3)},${pct(off - 1.4)}{fill:${c[tone]}}${pct(off - 0.9)},to{fill:${c.train}}`;
  const alt = 'RailMind in one picture. 50 simulated trains run on five corridors between Delhi, Mumbai, Howrah, Chennai, Bengaluru and Amritsar. Train 12301 falls 25 minutes behind at DDU junction and holds up three trains behind it. Four agents answer in turn: Sentinel notices, Cascade works out who gets held up, Resolution finds a way out, and Communication drafts the messages.';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${alt}">
<title>RailMind: one late train, and four agents working out what to do</title>
<style>
.w,.q,.late,.ring,.held{animation:${LOOP}s linear infinite}
${on.map((s, i) => `.w${i}{animation-name:w${i}}.q${i}{animation-name:q${i}}@keyframes w${i}{${light(s, 0)}}@keyframes q${i}{${light(s, 0.55)}}`).join('\n')}
.late{animation-name:late}@keyframes late{${turn(0.7, 'late')}}
${[3.5, 3.9, 4.3].map((s, i) => `.h${i}{animation-name:h${i}}@keyframes h${i}{${turn(s, 'held')}}`).join('')}
.ring{animation-name:ring;transform-box:fill-box;transform-origin:center}
@keyframes ring{0%,${pct(0.7)}{transform:scale(.2);opacity:0}${pct(0.8)}{transform:scale(.2);opacity:.9}${pct(2.4)}{transform:scale(1);opacity:0}${pct(2.5)}{transform:scale(.2);opacity:.9}${pct(4.1)},to{transform:scale(1);opacity:0}}
@media (prefers-reduced-motion:reduce){.w,.q,.late,.ring,.held{animation:none;opacity:1}.late{fill:${c.late}}.held{fill:${c.held}}}
</style>
${layout === 'narrow' ? `<rect width="${w}" height="${h}" rx="24" fill="${c.paper}"/>` : ''}
<g fill="none" stroke="${c.line}" stroke-width="${r(k * 0.13)}" stroke-linejoin="round" stroke-linecap="round">${tracks}</g>
<g fill="${c.stop}">${stops}</g>
<g fill="${c.quiet}">${towns}</g>
<g fill="${c.train}">${trains.join('')}</g>
<circle class="ring" cx="${r(lx)}" cy="${r(ly)}" r="${r(k * 1.7)}" fill="none" stroke="${c.late}" stroke-width="${r(k * 0.16)}"/>
${held.map(([a, b, t], i) => { const [x, y] = between(a, b, t); return `<circle class="held h${i}" cx="${r(x)}" cy="${r(y)}" r="${r(k * 0.2)}" fill="${c.train}"/>`; }).join('')}
<circle class="late" cx="${r(lx)}" cy="${r(ly)}" r="${r(k * 0.26)}" fill="${c.train}"/>
<g fill="${c.ink}">${here.svg}</g>
${rows}
</svg>
`;
}

const save = (name, svg) => writeFileSync(new URL(`${name}.svg`, import.meta.url), svg);
save('railmind-wide-light', draw('wide', 'light'));
save('railmind-wide-dark', draw('wide', 'dark'));
save('railmind-narrow', both(draw('narrow', 'light'), draw('narrow', 'dark')));
