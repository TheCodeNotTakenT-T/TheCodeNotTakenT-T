// Draws the KubeInsights picture: every attack path through its example cluster, and how many are left after one fix.
// Nothing here is typed in by hand. The paths are found and counted the way the project does it.
// The cluster is the project's own example: github.com/DSAI-Society-IIIT-Dharwad/CyberPaglus
//
//   node art/kubeinsights.mjs

import { writeFileSync } from 'node:fs';
import { at, both, r, write } from './type.mjs';

// Who can reach what. The two numbers say where to draw it, in percent.
const CLUSTER = {
  'internet': [0, 50, 'loadbalancer-svc web-frontend'], 'loadbalancer-svc': [14, 66, 'api-server web-frontend'],
  'dev-1': [0, 79, 'web-frontend background-worker'], 'dev-2': [0, 100, 'log-aggregator'], 'cicd-bot': [0, 6, 'sa-cicd'],
  'web-frontend': [31, 41, 'sa-webapp default internal-api-svc'], 'internal-api-svc': [43, 57, 'api-server'],
  'api-server': [56, 66, 'sa-worker db-url-config api-key'], 'background-worker': [32, 85, 'sa-worker'],
  'sa-worker': [68, 80, 'pod-exec'], 'pod-exec': [80, 80, 'worker-node-1'], 'worker-node-1': [92, 80, 'data-pvc'],
  'sa-webapp': [47, 39, 'secret-reader api-key'], 'secret-reader': [63, 35, 'db-credentials'], 'db-credentials': [80, 33, 'production-db'],
  'default': [47, 20, 'cluster-admin db-credentials'], 'cluster-admin': [63, 15, 'admin-token'], 'admin-token': [80, 15, 'kube-system'],
  'api-key': [80, 50, 'analytics-db'], 'db-url-config': [80, 64, 'analytics-db'],
  'log-aggregator': [26, 100, 'sa-logger'], 'sa-logger': [50, 100, 'node-reader'], 'node-reader': [72, 97, 'worker-node-1'],
  'sa-cicd': [27, 3, 'deployer cicd-deploy-token'], 'deployer': [53, -2, 'cicd-deploy-token'], 'cicd-deploy-token': [80, 1, 'production-db'],
  'production-db': [100, 25, ''], 'analytics-db': [100, 57, ''], 'kube-system': [100, 6, ''], 'data-pvc': [100, 97, ''],
};
const DOORS = ['internet', 'loadbalancer-svc', 'dev-1', 'dev-2', 'cicd-bot']; // where an attacker can start
const JEWELS = ['production-db', 'analytics-db', 'worker-node-1', 'kube-system', 'data-pvc']; // what they are after
const next = (name) => CLUSTER[name][2].split(' ').filter(Boolean);

/** Every way from a door to a jewel, in at most ten steps, never through the same place twice. */
function routes(without) {
  const found = [];
  const walk = (path) => {
    for (const to of next(path.at(-1))) {
      if (to === without || path.includes(to)) continue;
      if (path.length < 10) walk([...path, to]);
      if (JEWELS.includes(to)) found.push([...path, to]);
    }
  };
  for (const door of DOORS) if (door !== without) walk([door]);
  return found;
}

const all = routes();
const [weak, left] = Object.keys(CLUSTER).filter((n) => !DOORS.includes(n) && !JEWELS.includes(n)).map((n) => [n, routes(n)]).sort((a, b) => a[1].length - b[1].length)[0];

const THEMES = {
  dark: { ink: '#f3f0e6', quiet: '#a39d8c', line: '#6e342c', stop: '#a8655a', bad: '#ff7a6b', gold: '#ffd23f', paper: '#0d1117' },
  light: { ink: '#211d14', quiet: '#736a56', line: '#f1c4ba', stop: '#cf8b7e', bad: '#cf2f24', gold: '#e5a100', paper: '#ffffff' },
};
const LAYOUTS = {
  wide: { w: 1200, h: 540, box: [404, 58, 616, 424], label: 17, big: [70, 238, 236], small: [78, 354, 46], say: [80, 398, 20] },
  narrow: { w: 720, h: 940, box: [44, 70, 470, 500], label: 21, big: [48, 798, 250], small: [336, 752, 52], say: [338, 802, 25] },
};
const LOOP = 13; // seconds
const pct = (s) => `${r((s / LOOP) * 100)}%`;

function draw(layout, theme) {
  const { w, h, box, label, big, small, say } = LAYOUTS[layout];
  const c = THEMES[theme];
  const spot = (name) => [box[0] + (CLUSTER[name][0] / 100) * box[2], box[1] + (CLUSTER[name][1] / 100) * box[3]];
  const step = (a, b) => {
    const [[x0, y0], [x1, y1]] = [spot(a), spot(b)];
    return `C${at(x0 + (x1 - x0) * 0.5, y0)} ${at(x1 - (x1 - x0) * 0.5, y1)} ${at(x1, y1)}`;
  };

  // The more paths use a connection, the thicker it is
  const links = (paths) => {
    const uses = {};
    for (const p of paths) for (let i = 1; i < p.length; i++) uses[`${p[i - 1]} ${p[i]}`] = (uses[`${p[i - 1]} ${p[i]}`] ?? 0) + 1;
    return Object.entries(uses).map(([k, n]) => { const [a, b] = k.split(' '); return `<path stroke-width="${r(1 + 1.9 * n ** 0.62)}" d="M${at(...spot(a))}${step(a, b)}"/>`; }).join('');
  };

  // One dot for every path
  const key = (p) => p.join(' ');
  const safe = new Set(left.map(key));
  const dots = (paths) => paths.map((p) => {
    const i = all.findIndex((q) => key(q) === key(p));
    const time = 1.15 * (p.length - 1) + 1.5;
    return `<circle r="${r(label * 0.3)}"><animateMotion dur="${r(time)}s" begin="-${r(((i * 0.618) % 1) * time)}s" repeatCount="indefinite" path="M${at(...spot(p[0]))}${p.slice(1).map((b, k) => step(p[k], b)).join('')}"/></circle>`;
  }).join('');

  const name = (n, dx, dy, anchor = 0) => write('mono', n, label, spot(n)[0] + dx * label, spot(n)[1] + dy * label, { anchor }).svg;
  const stops = Object.keys(CLUSTER).filter((n) => n !== weak && !DOORS.includes(n) && !JEWELS.includes(n)).map((n) => `<circle cx="${r(spot(n)[0])}" cy="${r(spot(n)[1])}" r="${r(label * 0.24)}"/>`).join('');
  const doors = DOORS.map((n) => `<circle cx="${r(spot(n)[0])}" cy="${r(spot(n)[1])}" r="${r(label * 0.42)}"/>`).join('');
  const s = label * 0.62;
  const jewels = JEWELS.map((n) => `<path d="M${at(spot(n)[0], spot(n)[1] - s)}l${r(s)} ${r(s)}l${r(-s)} ${r(s)}l${r(-s)} ${r(-s)}Z"/>`).join('');
  const [wx, wy] = spot(weak);
  const tag = write('mono', weak, label, wx + label * 0.5, wy - label * 1.3, { anchor: 1 });

  const words = (n, title, lines) => write('title', String(n), big[2], big[0], big[1], { tracking: -20 }).svg
    + write('title', title, small[2], small[0], small[1]).svg
    + `<g fill="${c.quiet}">${lines.map((t, i) => write('mono', t, say[2], say[0], say[1] + i * say[2] * 1.45).svg).join('')}</g>`;
  const cut = 5.6;
  const back = 12.2;
  const swap = (from, to) => `0%,${pct(cut)}{opacity:${from}}${pct(cut + 0.5)},${pct(back)}{opacity:${to}}${pct(back + 0.6)},to{opacity:${from}}`;
  const alt = `KubeInsights in one picture. ${all.length} attack paths lead through an example Kubernetes cluster to its databases and other valuables. ${all.length - left.length} of them go through one pod, ${weak}. With that pod fixed, ${left.length} are left.`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${alt}">
<title>KubeInsights: ${all.length} attack paths, and the one fix that closes ${all.length - left.length} of them</title>
<style>
.lost,.before,.after,.off,.ring{animation:${LOOP}s linear infinite}
.lost{animation-name:lost}@keyframes lost{${swap(1, 0.2)}}
.before{animation-name:before}@keyframes before{${swap(1, 0)}}
.after{animation-name:after;opacity:0}@keyframes after{${swap(0, 1)}}
.ring{animation-name:ring;transform-box:fill-box;transform-origin:center;opacity:0}
@keyframes ring{0%,${pct(2.4)}{transform:scale(.2);opacity:0}${pct(2.5)}{transform:scale(.2);opacity:.9}${pct(4)}{transform:scale(1);opacity:0}${pct(4.1)}{transform:scale(.2);opacity:.9}${pct(5.6)},to{transform:scale(1);opacity:0}}
@media (prefers-reduced-motion:reduce){.lost,.before,.after,.ring{animation:none}.dots{display:none}}
</style>
${layout === 'narrow' ? `<rect width="${w}" height="${h}" rx="24" fill="${c.paper}"/>` : ''}
<g fill="none" stroke="${c.line}" stroke-linecap="round"><g class="lost">${links(all)}</g>${links(left)}</g>
<g fill="${c.stop}">${stops}</g>
<g class="dots" fill="${c.bad}"><g class="before">${dots(all.filter((p) => !safe.has(key(p))))}</g>${dots(left)}</g>
<g fill="${c.paper}" stroke="${c.bad}" stroke-width="${r(label * 0.16)}">${doors}</g>
<g fill="${c.gold}">${jewels}</g>
<g fill="${c.quiet}">${name('internet', -0.4, -1)}${name('cicd-bot', -0.4, -1)}${name('dev-1', -0.4, -1)}${name('dev-2', -0.4, -1)}${name('kube-system', 1.1, 0.32)}${name('production-db', 1.1, 0.32)}${name('analytics-db', 1.1, 0.32)}${name('worker-node-1', 1.1, 0.32)}${name('data-pvc', 1.1, 0.32)}</g>
<circle class="ring" cx="${r(wx)}" cy="${r(wy)}" r="${r(label * 2.6)}" fill="none" stroke="${c.bad}" stroke-width="${r(label * 0.2)}"/>
<circle cx="${r(wx)}" cy="${r(wy)}" r="${r(label * 0.62)}" fill="${c.paper}" stroke="${c.quiet}" stroke-width="${r(label * 0.16)}"/>
<circle class="before" cx="${r(wx)}" cy="${r(wy)}" r="${r(label * 0.72)}" fill="${c.bad}"/>
<g fill="${c.ink}">${tag.svg}</g>
<path class="after" stroke="${c.ink}" stroke-width="${r(label * 0.1)}" d="M${at(tag.left - 3, wy - label * 1.61)}H${r(tag.right + 3)}"/>
<g fill="${c.ink}"><g class="before">${words(all.length, 'attack paths', [`${all.length - left.length} of them go`, 'through one pod'])}</g><g class="after">${words(left.length, 'paths left', ['once that one', 'pod is fixed'])}</g></g>
</svg>
`;
}

const save = (name, svg) => writeFileSync(new URL(`${name}.svg`, import.meta.url), svg);
save('kubeinsights-wide-light', draw('wide', 'light'));
save('kubeinsights-wide-dark', draw('wide', 'dark'));
save('kubeinsights-narrow', both(draw('narrow', 'light'), draw('narrow', 'dark')));
console.log(`${all.length} attack paths, ${left.length} left without ${weak}`);
