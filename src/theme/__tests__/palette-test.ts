import { paletteFor } from '../palette';

describe('paletteFor', () => {
  test('light scheme uses a white ground and dark ink', () => {
    const palette = paletteFor('light');

    expect(palette.ground).toBe('#ffffff');
    expect(palette.ink).toBe('#22140f');
  });

  test('dark scheme uses a dark ground and light ink', () => {
    const palette = paletteFor('dark');

    expect(palette.ground).toBe('#17100e');
    expect(palette.ink).toBe('#f7eee9');
  });

  test('falls back to light when the device reports no scheme', () => {
    expect(paletteFor(null)).toEqual(paletteFor('light'));
    expect(paletteFor(undefined)).toEqual(paletteFor('light'));
  });

  test('brand colours stay the same in both schemes', () => {
    const light = paletteFor('light');
    const dark = paletteFor('dark');

    expect(dark.maroon).toBe(light.maroon);
    expect(dark.flame).toBe(light.flame);
    expect(dark.cocoa).toBe(light.cocoa);
  });
});
