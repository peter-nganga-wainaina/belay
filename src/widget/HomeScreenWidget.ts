// The home-screen widget, as the app sees it. Screens depend on this, never on the widget library.

export interface HomeScreenWidget {
  /** Whether this phone can show Belay's widget (Android only). */
  readonly isAvailable: boolean;
  /**
   * Redraws any Belay widgets on the home screen with what's left today. Does nothing when there
   * are none. When the day can't be loaded (offline, say) the widgets keep what they show.
   */
  refresh(): Promise<void>;
}

/** For phones and previews without the widget: iPhone and the web. */
export class NoHomeScreenWidget implements HomeScreenWidget {
  readonly isAvailable = false;
  async refresh(): Promise<void> {}
}
