// Draws Belay's app icon (two climbers joined by a rope: the user climbs, the partner belays)
// and renders every PNG the app needs, so all sizes come from one drawing. Needs rsvg-convert
// and ImageMagick (brew install librsvg imagemagick). Run: node scripts/icon/build-icons.mjs
import { execFileSync } from 'node:child_process';

const MAROON = '#7d1d3a';
const WALL = '#56122a';
const HOLD = '#b5654a';
const CLIMBER = '#ff8a1f';
const BELAYER = '#ffd9b3';
const ROPE = '#ffb466';

// Drawn on a 100 x 100 grid.
const wall = `
  <polygon points="58,100 100,100 100,0 76,0" fill="${WALL}"/>
  <circle cx="88" cy="20" r="3.5" fill="${HOLD}"/>
  <circle cx="86" cy="62" r="3.5" fill="${HOLD}"/>
  <circle cx="93" cy="84" r="3" fill="${HOLD}"/>`;

const limbs = 'fill="none" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"';
function figures({ climber = CLIMBER, belayer = BELAYER, rope = ROPE } = {}) {
  return `
  <path d="M35 72 C 47 70, 59 58, 70 46" fill="none" stroke="${rope}" stroke-width="3.5" stroke-linecap="round"/>
  <circle cx="73" cy="21" r="7" fill="${climber}"/>
  <path d="M73 30 L71 46 M72 34 L85 21 M72 34 L62 38 M71 46 L80 55 L80 64 M71 46 L64 58" stroke="${climber}" ${limbs}/>
  <circle cx="27" cy="59" r="7" fill="${belayer}"/>
  <path d="M27 67 L27 82 M27 82 L21 94 M27 82 L33 94 M27 71 L35 72 M27 71 L34 64" stroke="${belayer}" ${limbs}/>`;
}

// Shrinks a drawing toward the centre, to keep it inside the area a launcher's mask leaves visible.
const centred = (scale, body) =>
  `<g transform="translate(50 50) scale(${scale}) translate(-50 -50)">${body}</g>`;

const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${body}</svg>`;

// iOS masks the square itself, so its icon is full-bleed with no transparency.
const fullIcon = svg(
  `<rect width="100" height="100" fill="${MAROON}"/>${wall}${centred(0.86, figures())}`,
);

// Android adaptive icons: the launcher masks a 108dp canvas and only the middle 66dp is sure to
// show, so the figures sit well inside it. The wall stays in the background layer.
const androidBackground = svg(`<rect width="100" height="100" fill="${MAROON}"/>${wall}`);
const androidForeground = svg(centred(0.54, figures()));
const white = { climber: '#fff', belayer: '#fff', rope: '#fff' };
const androidMonochrome = svg(centred(0.54, figures(white)));

const outputs = [
  ['assets/icon.png', fullIcon, 1024, { opaque: true }],
  ['assets/favicon.png', fullIcon, 48],
  ['assets/android-icon-background.png', androidBackground, 512],
  ['assets/android-icon-foreground.png', androidForeground, 512],
  ['assets/android-icon-monochrome.png', androidMonochrome, 432],
];

for (const [file, source, size, { opaque = false } = {}] of outputs) {
  execFileSync('rsvg-convert', ['-w', String(size), '-h', String(size), '-o', file], {
    input: source,
  });
  // iOS rejects app icons with an alpha channel, even a fully opaque one.
  if (opaque) execFileSync('magick', [file, '-alpha', 'off', file]);
  console.log(`${file} ${size}px`);
}
