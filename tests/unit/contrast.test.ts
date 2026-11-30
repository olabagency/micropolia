import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(resolve(import.meta.dirname, '../../src/styles/tokens.css'), 'utf8');
const [lightCss = '', darkCss = ''] = css.split(":root[data-theme='dark']");
const readTokens = (source: string) =>
  Object.fromEntries(
    [...source.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]!]),
  );
const light = readTokens(lightCss);
const themes = { clair: light, sombre: { ...light, ...readTokens(darkCss) } };

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

const domains = 'economie vie famille memoire social politique justice pegre homme femme'.split(
  ' ',
);
const pairs: [string, string, number][] = [
  ...['page', 'page-glow-1', 'page-glow-2', 'card'].flatMap((bg): [string, string, number][] =>
    ['heading', 'ink', 'muted', 'link'].map((fg) => [fg, bg, 4.5]),
  ),
  // Texte large : le seuil est de 3.
  ...['logo-from', 'logo-to'].flatMap((fg): [string, string, number][] =>
    ['card', 'page-glow-1', 'page-glow-2'].map((bg) => [fg, bg, 3]),
  ),
  ['ink', 'field', 4.5],
  ['danger', 'danger-tint', 4.5],
  ['danger', 'card', 4.5],
  ['field-line', 'field', 3],
  ['field-line', 'card', 3],
  ...domains.flatMap((d): [string, string, number][] => [
    [`${d}-text`, `${d}-tint`, 4.5],
    [`${d}-text`, 'card', 4.5],
  ]),
];

describe.each(Object.entries(themes))('contrastes, thème %s', (_name, tokens) => {
  it.each(pairs)('%s sur %s ≥ %f', (fg, bg, minimum) => {
    expect(contrast(tokens[fg]!, tokens[bg]!)).toBeGreaterThanOrEqual(minimum);
  });

  it.each(['brand-from', 'brand-to', ...domains.map((d) => `${d}-strong`)])(
    'texte blanc sur %s ≥ 4.5',
    (bg) => {
      expect(contrast('#ffffff', tokens[bg]!)).toBeGreaterThanOrEqual(4.5);
    },
  );
});
