// Numbers, colours and lettering shared by the pictures in this folder.
// The letters come from IM FELL Double Pica and Commit Mono, both open fonts (see OFL.txt).

import { readFileSync } from 'node:fs';

const letters = JSON.parse(readFileSync(new URL('letters.json', import.meta.url), 'utf8'));

export const r = (n) => String(Math.round(n * 10) / 10);
export const at = (x, y) => `${r(x)} ${r(y)}`;
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const mix = (a, b, t) => `#${rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
export const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));

/** Text as outlines, so it looks the same on every device. */
export function write(face, text, size, x, y, { anchor = 0, tracking = 0 } = {}) {
  const { glyphs, kern } = letters[face];
  const k = size / 1000;
  let w = 0;
  const parts = [...text].map((c, i) => {
    const here = w;
    w += glyphs[c][0] + (kern[c + text[i + 1]] ?? 0) + tracking;
    return [glyphs[c][1], here, c];
  });
  w -= tracking;
  const left = x - w * k * anchor;
  const marks = parts.filter(([d]) => d).map(([d, dx]) => `<path transform="translate(${r(left + dx * k)} ${r(y)}) scale(${k})" d="${d}"/>`);
  return { svg: marks.join(''), left, right: left + w * k, xOf: (i) => left + parts[i][1] * k };
}

export const width = (face, text, size) => write(face, text, size, 0, 0).right;

/**
 * Folds the light and the dark drawing into one picture that follows the reader's theme.
 * They have the same shapes, so wherever they differ a variable holds the colour for each.
 */
export function both(light, dark) {
  const colour = /(#[0-9a-f]{6}|(?<=stop-opacity=")[\d.]+)/;
  const night = dark.split(colour);
  const names = new Map();
  const svg = light.split(colour).map((part, i) => {
    if (part === night[i]) return part;
    const pair = `${part} ${night[i]}`;
    if (!names.has(pair)) names.set(pair, `--c${names.size}`);
    return `var(${names.get(pair)})`;
  }).join('');
  const rules = (k) => [...names].map(([pair, name]) => `${name}:${pair.split(' ')[k]}`).join(';');
  return svg.replace('<style>', `<style>\n:root{${rules(0)}}\n@media (prefers-color-scheme:dark){:root{${rules(1)}}}`);
}
