// Notifications carry the screen to open in their data. Only screens Belay sends are opened, so a
// notification can't be used to send the app somewhere unexpected.

const SCREENS = ['/', '/together'] as const;

export type TappedScreen = (typeof SCREENS)[number];

/** The screen a tapped notification opens, or null for one Belay didn't send. */
export function screenForTap(data: unknown): TappedScreen | null {
  const url = (data as { url?: unknown } | null | undefined)?.url;
  return SCREENS.find((screen) => screen === url) ?? null;
}
