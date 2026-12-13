// Colours come from prototype.html's :root tokens. Brand colours are fixed; surface and
// text colours switch with the device's light/dark setting.

export type ColorScheme = 'light' | 'dark';

const brand = {
  maroon: '#7d1d3a',
  maroonShadow: '#56122a',
  cocoa: '#7a4b33',
  // Flame is reserved for streaks and the current camp.
  flame: '#ff8a1f',
  flameShadow: '#cf6409',
  // Ice is for days a rest day or a freeze covered.
  ice: '#3f97d6',
  onBrand: '#ffffff',
} as const;

const surfaces = {
  light: {
    ground: '#ffffff',
    ink: '#22140f',
    muted: '#86726a',
    line: '#f0e7e2',
    soft: '#f8f1ed',
    off: '#e6dbd5',
    offShadow: '#cdbfb8',
    // Maroon is too dark to read on the dark ground, so accents lift to a rose there.
    accent: '#7d1d3a',
    // The "streak is safe" note: a pale ice card with deep blue words.
    iceSoft: '#eaf4fc',
    iceInk: '#1d4f78',
    iceText: '#2b4a63',
    // The goal mountain's scenery.
    sky: '#fbe6da',
    sun: '#ffc98f',
    farRidge: '#e3c0ae',
    nearRidge: '#d2a690',
    rock: '#7a4b33',
    rockShade: '#643c28',
    tree: '#4a2c1c',
  },
  dark: {
    ground: '#17100e',
    ink: '#f7eee9',
    muted: '#a8958c',
    line: '#2e221f',
    soft: '#211714',
    off: '#3a2d29',
    offShadow: '#271d1a',
    accent: '#d0587a',
    iceSoft: '#13212d',
    iceInk: '#a9d2f0',
    iceText: '#c6dcec',
    sky: '#1c1218',
    sun: '#efe2d8',
    farRidge: '#2e1f1d',
    nearRidge: '#3a2723',
    rock: '#5b3524',
    rockShade: '#45271a',
    tree: '#20140e',
  },
} as const;

export type Palette = typeof brand & (typeof surfaces)[ColorScheme];

export function paletteFor(scheme: ColorScheme | null | undefined): Palette {
  return { ...brand, ...surfaces[scheme === 'dark' ? 'dark' : 'light'] };
}
