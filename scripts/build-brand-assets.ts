import { Resvg } from 'npm:@resvg/resvg-js@2.6.2';
import {
  MARK_BOUNDS,
  MARK_PATH,
  MARK_STROKE,
  STAR_GRADIENT,
  STAR_PATH,
  STAR_STROKE,
  STEPS_GRADIENT,
} from '../src/components/brand/mark.ts';

/**
 * Renders every raster brand asset from one vector source, so the app icon, the Android adaptive
 * icon, the splash, the favicon and the site's logo can never drift apart.
 *
 *   npm run brand:assets
 *
 * A local android folder keeps its own copies: `npx expo prebuild --platform android --no-clean`
 * renews them (without --no-clean it deletes and rebuilds the folder).
 */

const CENTER = {
  x: (MARK_BOUNDS.left + MARK_BOUNDS.right) / 2,
  y: (MARK_BOUNDS.top + MARK_BOUNDS.bottom) / 2,
};

const BACKGROUND = '#050510';

const linearGradient = (id: string, { from, to, stops }: typeof STEPS_GRADIENT) => `
    <linearGradient id="${id}" x1="${from[0]}" y1="${from[1]}" x2="${to[0]}" y2="${to[1]}" gradientUnits="userSpaceOnUse">${stops
      .map(([offset, color]) => `<stop offset="${offset}" stop-color="${color}"/>`)
      .join('')}</linearGradient>`;

const defs = `
  <defs>${linearGradient('steps', STEPS_GRADIENT)}${linearGradient('star', STAR_GRADIENT)}
    <radialGradient id="glow" cx="0.5" cy="0.45" r="0.6">
      <stop offset="0" stop-color="#4C1D95" stop-opacity="0.55"/>
      <stop offset="1" stop-color="${BACKGROUND}" stop-opacity="0"/>
    </radialGradient>
  </defs>`;

const backdrop = `<rect width="120" height="120" fill="${BACKGROUND}"/><rect width="120" height="120" fill="url(#glow)"/>`;

const mark = (steps: string, star: string) => `
  <path d="${MARK_PATH}" fill="none" stroke="${steps}" stroke-width="${MARK_STROKE}"
        stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${STAR_PATH}" fill="${star}" stroke="${star}" stroke-width="${STAR_STROKE}"
        stroke-linejoin="round"/>`;

type Drawing = {
  /** Size of the mark on the canvas. Left out, only the background is drawn. */
  scale?: number;
  background?: boolean;
  /** White throughout: Android tints it with the person's own theme colour. */
  monochrome?: boolean;
};

function svg({ scale, background = false, monochrome = false }: Drawing): string {
  const drawing = monochrome ? mark('#FFFFFF', '#FFFFFF') : mark('url(#steps)', 'url(#star)');
  const placed = scale
    ? `<g transform="translate(60 60) scale(${scale}) translate(${-CENTER.x} ${-CENTER.y})">${drawing}</g>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">${defs}${background ? backdrop : ''}${placed}</svg>`;
}

// Android masks an adaptive icon to a circle of about 66% of the canvas. The mark's corner sits far
// from its centre, so it needs this much room to not lean on the edge.
const ADAPTIVE_SCALE = 0.5;

const ASSETS: ({ file: string; size: number } & Drawing)[] = [
  // Full-bleed: iOS and the store apply their own mask.
  { file: 'assets/icon.png', size: 1024, scale: 0.68, background: true },
  { file: 'assets/adaptive-icon.png', size: 1024, scale: ADAPTIVE_SCALE },
  { file: 'assets/adaptive-background.png', size: 1024, background: true },
  { file: 'assets/adaptive-monochrome.png', size: 1024, scale: ADAPTIVE_SCALE, monochrome: true },
  { file: 'assets/splash-icon.png', size: 1024, scale: 0.56 },
  // The status bar: a silhouette a few millimetres wide, which Android colours itself.
  { file: 'assets/notification-icon.png', size: 96, scale: 0.92, monochrome: true },
  // Small sizes get a larger mark: the detail that matters at 48 px is the silhouette.
  { file: 'assets/favicon.png', size: 48, scale: 0.8, background: true },
];

if (import.meta.main) {
  const outDir = Deno.args[0];
  for (const asset of ASSETS) {
    const rendered = new Resvg(svg(asset), { fitTo: { mode: 'width', value: asset.size } })
      .render()
      .asPng();
    const target = outDir ? `${outDir}/${asset.file.split('/').pop()}` : asset.file;
    await Deno.writeFile(target, rendered);
    console.log(`${target}  ${asset.size}px  ${rendered.length} bytes`);
  }
  const vectors = outDir
    ? [`${outDir}/minito-mark.svg`]
    : ['assets/brand/minito-mark.svg', 'site/static/mark.svg'];
  for (const target of vectors) {
    await Deno.writeTextFile(target, svg({ scale: 0.68, background: true }) + '\n');
  }
}
