// Draws the yellow wood at the top of my profile.
// Every leaf is one contribution from the last year. The ones still falling are from the last seven days.
//
//   node art/wood.mjs            asks GitHub for the numbers (needs GITHUB_TOKEN)
//   node art/wood.mjs 658 36     uses these numbers instead

import { writeFileSync } from 'node:fs';
import { at, both, clamp, mix, r, width, write } from './type.mjs';

const LOGIN = 'TheCodeNotTakenT-T';

// ---------------------------------------------------------------- the numbers

async function contributions() {
  const query = `query($login: String!) { user(login: $login) { contributionsCollection { contributionCalendar {
    totalContributions weeks { contributionDays { contributionCount } } } } } }`;
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { authorization: `bearer ${process.env.GITHUB_TOKEN}` },
    body: JSON.stringify({ query, variables: { login: LOGIN } }),
  });
  const calendar = (await res.json()).data?.user?.contributionsCollection?.contributionCalendar;
  if (!calendar) throw new Error(`GitHub answered ${res.status} without a calendar`);
  const days = calendar.weeks.flatMap((w) => w.contributionDays.map((d) => d.contributionCount));
  return { year: calendar.totalContributions, week: days.slice(-7).reduce((a, b) => a + b, 0) };
}

// ---------------------------------------------------------------- small tools

/** The same seed always gives the same wood, so it changes only where the numbers do. */
function dice(seed) {
  let a = seed;
  const roll = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const between = (lo, hi) => lo + (hi - lo) * roll();
  const near = () => (roll() + roll() + roll()) / 1.5 - 1; // -1 to 1, mostly around 0
  const pick = (xs) => xs[Math.floor(roll() * xs.length)];
  return { roll, between, near, pick };
}

/** One swing there and back, as eight keyframes. */
const wave = (at) => Array.from({ length: 9 }, (_, i) => `${i * 12.5}%{${at((i / 8) * 2 * Math.PI)}}`).join('');
/** A drop that gathers, hangs, then falls faster and faster. Twelve keyframes. */
const drip = (fall) => Array.from({ length: 13 }, (_, i) => {
  const t = clamp((i - 4) / 6);
  return `${r((i / 12) * 100)}%{transform:translateY(${r(t * t * fall)}px);opacity:${i < 1 || i > 10 ? 0 : i < 3 ? i * 0.45 : 1}}`;
}).join('');

// ---------------------------------------------------------------- the two prints

const THEMES = {
  dark: {
    paper: '#0d1117', ink: '#f3f0e6', trunk: '#d9d6cb', mark: '#2b2a26', haze: '#4a3710',
    crown: ['#45340e', '#a97712'], leaf: ['#ffe88f', '#ffd23f', '#f5b31c', '#d98a10'],
    road: ['#7a5c1a', '#221f17'], gold: '#b98a1d', stone: '#cfae5a', grass: '#8a6a1c',
    plank: '#d9d6cb', chosen: '#ffd23f', carve: '#17150f', tear: '#79c0ff', glow: '#f0ae1f', glowAt: 0.5, halo: '#1a160d', rock: ['#ebe8dc', '#a8a497'],
  },
  light: {
    paper: '#ffffff', ink: '#211d14', trunk: '#3b342a', mark: '#f7f1e1', haze: '#ecd9a0',
    crown: ['#fbeec4', '#f3c53d'], leaf: ['#f6c21c', '#e5a100', '#cf8600', '#a96700'],
    road: ['#efdca4', '#efe8d6'], gold: '#f5cf5a', stone: '#b99b52', grass: '#c9a544',
    plank: '#3b342a', chosen: '#f3b90d', carve: '#fffaf0', tear: '#1f78d1', glow: '#ffd75e', glowAt: 0.55, halo: '#fff8e3', rock: ['#efe7d3', '#b5aa90'],
  },
};

const LAYOUTS = {
  wide: {
    w: 1200, h: 600, horizon: 326, fork: 2.45, spread: 250, trees: 60,
    title: [['The Code Not Taken T-T', 94, 172]], sign: 132, mile: [0.325, 1.42, 78],
    // Trees close to you, placed by hand: [where the foot is, how far away, how tall]
    front: [[26, 1.3, 900], [82, 1.9, 880], [266, 2.4, 985], [913, 2.45, 1010], [1122, 1.85, 890], [1180, 1.28, 900]],
    boughs: [[34, 20, 150, 60], [176, -4, 120, 44], [300, -18, 110, 30], [1168, 24, 150, 64], [1030, -4, 120, 44], [900, -18, 110, 30]],
  },
  narrow: {
    w: 720, h: 980, horizon: 664, fork: 2.45, spread: 150, trees: 34,
    title: [['The Code', 146, 208], ['Not Taken', 146, 348], ['T-T', 146, 492]], sign: 132, mile: [0.2, 1.5, 92],
    front: [[20, 1.35, 1160], [702, 1.4, 1190]],
    boughs: [[50, 26, 120, 50], [190, 2, 100, 30], [676, 26, 120, 50], [540, 2, 100, 30]],
  },
};
const TITLE_AT = 2.6; // how far away the title stands

// Everything moves on one clock, 15 steps a second. A browser then repaints the picture 15 times a second and not 60.
const RATE = 15;
const SWAY = 4.8;
const TEAR = 4.8;

// ---------------------------------------------------------------- the wood

function draw({ year, week }, layout, theme) {
  const { w, h, horizon, fork, spread } = LAYOUTS[layout];
  const c = THEMES[theme];
  const d = dice(1916); // the year of the book that opens with the poem
  const mid = w / 2;

  // Things get smaller and closer to the horizon as z grows. z = 1 is just below the frame.
  const drop = h + 26 - horizon;
  const ground = (z) => horizon + drop / z;
  const far = (z) => clamp((z - 1.2) / 7);
  const tone = (near, z) => mix(near, c.haze, z < TITLE_AT ? far(z) * 0.4 : 0.42 + 0.5 * far(z) ** 0.8);

  // Two roads: the same one up to the fork, then -1 goes left and 1 goes right.
  const past = (z) => Math.max(0, z - fork + 0.75);
  const half = (z) => 150 - 48 * clamp(past(z) / 2.4) ** 0.8;
  const middle = (z, side) => side * spread * (past(z) ** 2 / (past(z) + 1.05)) + (side > 0 ? 120 * Math.sin(past(z) * 0.5) * clamp(past(z) / 2) : 0);
  const onRoad = (x, z, room) => [-1, 1].some((side) => Math.abs((x - mid) * z - middle(z, side)) < half(z) + room);

  const steps = Array.from({ length: 50 }, (_, i) => 1.058 ** i);
  const road = (side) => {
    const edge = (sign) => steps.map((z) => at(mid + (middle(z, side) + sign * half(z)) / z, ground(z)));
    return `<path d="M${edge(-1).join('L')}L${edge(1).reverse().join('L')}Z"/>`;
  };

  // A stepping stone for every commit. The road on the left has had more feet on it.
  const stones = [];
  for (const [side, gap, from] of [[-1, 1.115, fork * 1.13], [1, 1.29, fork * 1.18], [-1, 1.14, 1.12]]) {
    for (let z = from; z < (from < fork ? fork * 0.97 : 13); z *= gap) {
      const x = mid + (middle(z, side) + 16 * d.near()) / z;
      stones.push(`<ellipse cx="${r(x)}" cy="${r(ground(z))}" rx="${r(27 / z)}" ry="${r(9 / z)}"/>`);
    }
  }

  // Trees
  const trees = [];
  for (let i = 0; i < 900 && trees.length < LAYOUTS[layout].trees; i++) {
    const z = 1 / d.between(1 / 11, 1 / 2.7);
    const x = d.between(0, w);
    const reach = 180 / z ** 0.86;
    if (x < reach || x > w - reach || onRoad(x, z, 46) || trees.some((t) => Math.abs(t.x - x) < 84 / Math.max(z, t.z) + 6 && Math.abs(t.z - z) < 1.6)) continue;
    trees.push({ x, z, tall: d.between(520, 700), lean: d.near() * 26, seed: i });
  }
  for (const [x, z, tall] of LAYOUTS[layout].front) trees.push({ x, z, tall, lean: d.near() * 30, seed: x, front: true });
  trees.sort((a, b) => b.z - a.z);

  const clusters = []; // where leaves can grow
  for (const t of trees) {
    const top = ground(t.z) - t.tall / t.z;
    const size = 138 / t.z ** 0.86;
    t.blobs = Array.from({ length: 9 }, (_, i) => ({
      x: t.x + t.lean / t.z + (i ? d.near() * size * 1.15 : 0), y: top + size * (0.25 + (i ? d.near() * 0.9 : 0)), s: size * d.between(0.3, 0.58),
    }));
    if (top > -size) for (const b of t.blobs) clusters.push({ x: b.x, y: b.y, rx: b.s * 1.05, ry: b.s * 0.95, z: t.z, w: b.s ** 2.15 });
  }
  for (const [x, y, rx, ry] of LAYOUTS[layout].boughs) clusters.push({ x, y, rx, ry, z: 1.35, w: (rx * ry) ** 0.5 * 26, bough: true });

  const trunk = (t) => {
    const foot = ground(t.z);
    const top = foot - t.tall / t.z;
    const wide = 25 / t.z;
    const tip = t.x + t.lean / t.z;
    const bend = t.x + (t.lean * 0.2) / t.z;
    const waist = foot - wide * 2.4;
    const half = (foot + top) / 2;
    const body = `M${at(t.x - wide * 0.82, foot)}Q${at(t.x - wide * 0.5, foot - wide * 0.6)} ${at(t.x - wide * 0.46, waist)}Q${at(bend - wide * 0.4, half)} ${at(tip - wide * 0.16, top)}`
      + `L${at(tip + wide * 0.16, top)}Q${at(bend + wide * 0.36, half)} ${at(t.x + wide * 0.44, waist)}Q${at(t.x + wide * 0.5, foot - wide * 0.6)} ${at(t.x + wide * 0.84, foot)}Z`;
    let s = `<path fill="${tone(c.trunk, t.z)}" d="${body}"/>`;
    const arms = t.blobs.slice(1, 5).map((b, i) => {
      const y0 = top + (foot - top) * (t.front ? 0.04 + 0.035 * i : 0.16 + 0.1 * i);
      return `M${at(tip + (t.x - tip) * 0.2, y0)}Q${at((t.x + b.x) / 2, y0 - 8 / t.z)} ${at(b.x, b.y)}`;
    });
    s += `<path fill="none" stroke="${tone(c.trunk, t.z)}" stroke-width="${r(7 / t.z)}" stroke-linecap="round" d="${arms.join('')}"/>`;
    if (t.z < 3.2) {
      const bark = dice(t.seed * 7 + 3);
      const cuts = Array.from({ length: Math.round(30 / t.z) }, () => {
        const y = bark.between(Math.max(top, 0), foot - wide);
        const side = bark.roll() < 0.5 ? -1 : 1;
        const len = wide * bark.between(0.14, 0.42);
        return `M${at(t.x + side * wide * 0.4 + ((tip - t.x) * (foot - y)) / (foot - top), y)}h${r(-side * len)}`;
      });
      s += `<path stroke="${tone(c.mark, t.z)}" stroke-width="${r(3.4 / t.z)}" stroke-linecap="round" d="${cuts.join('')}"/>`;
    }
    return s;
  };
  const crown = (t) => `<path fill="${mix(c.crown[1], c.crown[0], far(t.z) ** 0.6)}" d="${t.blobs.map((b) => `M${at(b.x - b.s, b.y)}a${r(b.s)} ${r(b.s * 0.86)} 0 1 0 ${r(b.s * 2)} 0a${r(b.s)} ${r(b.s * 0.86)} 0 1 0 ${r(-b.s * 2)} 0`).join('')}"/>`;

  // Leaves: exactly one for every contribution. One that has settled stays where it is tomorrow.
  const title = LAYOUTS[layout].title;
  const overTitle = (x, y) => title.some(([, size, base]) => y > base - size * 0.82 && y < base + size * 0.16 && Math.abs(x - mid) < w * 0.455);
  const leaf = (x, y, s, turn) => {
    const a = (turn * Math.PI) / 180;
    const p = (px, py) => at(x + (px * Math.cos(a) - py * Math.sin(a)) * s, y + (px * Math.sin(a) + py * Math.cos(a)) * s);
    return `M${p(0, -6)}Q${p(4.6, -1.4)} ${p(0, 6)}Q${p(-4.6, -1.4)} ${p(0, -6)}Z`;
  };
  const falling = Math.min(week, year, layout === 'wide' ? 36 : 24);
  const total = clusters.reduce((a, k) => a + k.w, 0);
  const behind = c.leaf.map(() => []);
  const before = c.leaf.map(() => []);
  for (let i = 0; i < year - falling; i++) {
    const shade = Math.floor(d.roll() ** 1.15 * c.leaf.length);
    if (i % 9 === 0) { // some have landed, most of them on the road nobody took
      for (let k = 0; k < 40; k++) {
        const z = 1 / d.between(1 / 7, 1 / 1.12);
        const x = z > fork && d.roll() < 0.75 ? mid + (middle(z, 1) + d.near() * half(z) * 1.1) / z : d.between(0, w);
        const stone = LAYOUTS[layout].mile;
        const onStone = Math.abs(x - stone[0] * w) < stone[2] * 0.75 && ground(z) > ground(stone[1]) - stone[2] * 1.3 && ground(z) < ground(stone[1]) + 6;
        if (k < 39 && (onStone || (z < fork && Math.abs((x - mid) * z) < 60))) continue;
        (z > TITLE_AT ? behind : before)[shade].push(leaf(x, ground(z), 2.1 / z ** 0.9, 90 + d.near() * 60));
        break;
      }
      continue;
    }
    let x, y, k;
    for (let tries = 0; tries < 30; tries++) {
      let hit = d.roll() * total;
      k = clusters.find((q) => (hit -= q.w) <= 0) ?? clusters.at(-1);
      const out = Math.sqrt(d.roll());
      const way = d.between(0, 2 * Math.PI);
      x = k.x + Math.cos(way) * out * k.rx;
      y = k.y + Math.sin(way) * out * k.ry;
      if (y > 3 && x > 3 && x < w - 3 && !(k.z < TITLE_AT && overTitle(x, y))) break;
    }
    (k.z > TITLE_AT ? behind : before)[shade].push(leaf(x, clamp(y, 3, h), (k.bough ? 2.2 : 2.35 / k.z ** 0.55) * d.between(0.8, 1.2), d.between(0, 360)));
  }
  const print = (sets) => sets.map((ds, i) => (ds.length ? `<path fill="${c.leaf[i]}" d="${ds.join('')}"/>` : '')).join('');
  const air = dice(1874); // the year the poet was born
  const drifting = Array.from({ length: falling }, (_, i) => {
    const x = ((i + 0.5) / falling) * w + air.near() * 40;
    const time = air.pick([12, 16, 20]);
    const late = (span) => -Math.floor(air.roll() * span * RATE) / RATE;
    const shape = leaf(0, 0, air.between(1.35, 2.1), air.between(0, 180));
    return `<g class="f" style="animation-duration:${time}s;animation-timing-function:steps(${time * RATE});animation-delay:${late(time).toFixed(3)}s"><g transform="translate(${r(x)} 0)"><path class="s" style="animation-delay:${late(SWAY).toFixed(3)}s" fill="${c.leaf[i % 3]}" d="${shape}"/></g></g>`;
  });

  // The sign at the fork
  const pole = ground(fork * 1.06);
  const u = LAYOUTS[layout].sign / 128;
  const plank = (x, y, text, dir, fill, ink) => {
    const t = write('mono', text, 21 * u, 0, 0);
    const len = t.right + 40 * u;
    const box = dir < 0
      ? `M${at(x, y)}h${r(-len)}l${r(-15 * u)} ${r(16 * u)}l${r(15 * u)} ${r(16 * u)}h${r(len)}Z`
      : `M${at(x, y)}h${r(len)}l${r(15 * u)} ${r(16 * u)}l${r(-15 * u)} ${r(16 * u)}h${r(-len)}Z`;
    const words = write('mono', text, 21 * u, dir < 0 ? x - len + 14 * u : x + 26 * u, y + 22.5 * u);
    return { svg: `<path fill="${fill}" d="${box}"/><g fill="${ink}">${words.svg}</g>`, end: words };
  };
  const right = plank(mid - 12 * u, pole - 118 * u, 'the-code-not-taken', 1, c.chosen, '#17150f');
  const left = plank(mid + 12 * u, pole - 76 * u, 'main', -1, c.plank, c.carve);
  const head = write('mono', 'HEAD', 16 * u, 0, 0);
  const hx = right.end.left + 78 * u;
  const hang = `<path stroke="${c.chosen}" stroke-width="${r(1.6 * u)}" d="M${at(hx + 9 * u, pole - 86 * u)}v${r(11 * u)}M${at(hx + head.right + 11 * u, pole - 86 * u)}v${r(11 * u)}"/>
    <rect fill="${c.chosen}" x="${r(hx)}" y="${r(pole - 75 * u)}" width="${r(head.right + 20 * u)}" height="${r(25 * u)}" rx="${r(2 * u)}"/><g fill="#17150f">${write('mono', 'HEAD', 16 * u, hx + 10 * u, pole - 57 * u).svg}</g>`;
  const sign = `<path fill="${c.plank}" d="M${at(mid - 6 * u, pole)}L${at(mid - 4.6 * u, pole - 136 * u)}h${r(9.2 * u)}L${at(mid + 6 * u, pole)}Z"/>${left.svg}${right.svg}${hang}`;

  // A milestone with the count on it, painted like the ones on India's national highways
  const [mx, mz, mw] = LAYOUTS[layout].mile;
  const mt = mw * 1.16;
  const count = write('title', String(year), mw * (year > 999 ? 0.36 : 0.45), 0, -mt * 0.53, { anchor: 0.5 });
  const slab = `M${at(-mw / 2, 0)}V${r(-mt * 0.6)}a${r(mw / 2)} ${r(mt * 0.4)} 0 0 1 ${r(mw)} 0V0Z`;
  const mile = `<g transform="translate(${at(mx * w, ground(mz))})"><path fill="${c.rock[1]}" d="${slab}" transform="translate(${r(mw * 0.08)} ${r(-mw * 0.03)})"/><path fill="${c.rock[0]}" d="${slab}"/>
    <path fill="${c.chosen}" d="M${at(-mw / 2, -mt * 0.42)}V${r(-mt * 0.6)}a${r(mw / 2)} ${r(mt * 0.4)} 0 0 1 ${r(mw)} 0V${r(-mt * 0.42)}Z"/>
    <g fill="#17150f">${count.svg}${write('mono', 'leaves', mw * 0.2, 0, -mt * 0.17, { anchor: 0.5 }).svg}</g></g>`;

  // The title stands in the wood, so the closest trees pass in front of it
  const lines = title.map(([text, size, y]) => write('title', text, size, mid, y, { anchor: 0.5 }));
  const last = title.at(-1);
  const eyes = [last[0].length - 3, last[0].length - 1].map((i) => lines.at(-1).xOf(i) + width('title', 'T', last[1]) / 2);
  const tear = (x, i) => `<path class="t" style="animation-delay:${-i * 2.4}s" d="M${at(x, last[2] + last[1] * 0.1)}c${r(last[1] * 0.075)} ${r(last[1] * 0.11)} ${r(last[1] * 0.075)} ${r(last[1] * 0.17)} 0 ${r(last[1] * 0.17)}s${r(-last[1] * 0.075)} ${r(-last[1] * 0.06)} 0 ${r(-last[1] * 0.17)}Z"/>`;

  const back = trees.filter((t) => t.z > TITLE_AT);
  const front = trees.filter((t) => t.z <= TITLE_AT);
  const squash = r(((h - horizon) / (w * 0.48)) * 9.6) / 10;
  const words = `${year} leaves, one for each contribution in the last year.${falling ? ' The ones still falling are from this week.' : ''}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="The Code Not Taken T-T. ${words}">
<title>${words}</title>
<style>
.f{animation:f linear infinite}
@keyframes f{from{transform:translateY(-16px)}to{transform:translateY(${h + 16}px)}}
.s{animation:s ${SWAY}s steps(${(SWAY * RATE) / 8}) infinite}
@keyframes s{${wave((a) => `transform:translate(${r(30 * Math.sin(a))}px,${r(5 * Math.cos(2 * a))}px) rotate(${r(58 * Math.sin(a + 0.6))}deg)`)}}
.t{animation:t ${TEAR}s steps(${(TEAR * RATE) / 12}) infinite;fill:${c.tear}}
@keyframes t{${drip((ground(4.2) - last[2]) * 0.92)}}
@media (prefers-reduced-motion:reduce){.f,.s,.t{animation:none}.f{transform:translateY(${r(h * 0.62)}px)}}
</style>
<defs>
<radialGradient id="g" gradientUnits="userSpaceOnUse" cx="${mid}" cy="${horizon - 6}" r="${r(w * 0.48)}" gradientTransform="translate(0 ${r((horizon - 6) * (1 - squash))}) scale(1 ${squash})"><stop stop-color="${c.glow}" stop-opacity="${c.glowAt}"/><stop offset=".45" stop-color="${c.glow}" stop-opacity="${r(c.glowAt * 3.4) / 10}"/><stop offset="1" stop-color="${c.glow}" stop-opacity="0"/></radialGradient>
<linearGradient id="r" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${horizon}" y2="${h}"><stop stop-color="${c.road[0]}"/><stop offset=".62" stop-color="${mix(c.road[0], c.road[1], 0.6)}"/><stop offset="1" stop-color="${c.road[1]}" stop-opacity="0"/></linearGradient>
<linearGradient id="q" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${horizon}" y2="${r(ground(fork * 0.86))}"><stop stop-color="${c.gold}"/><stop offset=".6" stop-color="${c.gold}" stop-opacity=".75"/><stop offset="1" stop-color="${c.gold}" stop-opacity="0"/></linearGradient>
</defs>
${layout === 'narrow' ? `<rect width="${w}" height="${h}" rx="24" fill="${c.paper}"/>` : ''}<rect width="${w}" height="${h}" fill="url(#g)"/>
<g fill="url(#r)">${road(-1)}</g><g fill="url(#q)">${road(1)}</g>
<g fill="${c.stone}" opacity=".55">${stones.join('')}</g>
${back.map((t) => crown(t) + trunk(t)).join('\n')}
<g>${print(behind)}</g>
<g fill="${c.ink}" stroke="${c.halo}" stroke-width="${r(6000 / title[0][1])}" stroke-linejoin="round" paint-order="stroke">${lines.map((l) => l.svg).join('')}</g>
${eyes.map(tear).join('')}
${front.map((t) => trunk(t)).join('\n')}
${sign}
${mile}
<g>${print(before)}</g>
${drifting.join('')}
</svg>
`;
}

// ---------------------------------------------------------------- go

const given = process.argv.slice(2).map(Number);
const numbers = given.length ? { year: given[0], week: given[1] ?? 0 } : await contributions();
const save = (name, svg) => writeFileSync(new URL(`${name}.svg`, import.meta.url), svg);
save('wood-wide-light', draw(numbers, 'wide', 'light'));
save('wood-wide-dark', draw(numbers, 'wide', 'dark'));
save('wood-narrow', both(draw(numbers, 'narrow', 'light'), draw(numbers, 'narrow', 'dark')));
console.log(`${numbers.year} leaves, ${numbers.week} of them from this week`);
