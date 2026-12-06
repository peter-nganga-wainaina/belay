import {
  DEFAULT_WIDGET_PREFERENCES,
  type WidgetPreferences,
  type WidgetPreferencesStore,
} from './widgetPreferences';

/** In-memory widget preferences, for tests. */
export class FakeWidgetPreferences implements WidgetPreferencesStore {
  saved: WidgetPreferences = DEFAULT_WIDGET_PREFERENCES;
  failNextSave = false;

  async load(): Promise<WidgetPreferences> {
    return this.saved;
  }

  async save(preferences: WidgetPreferences): Promise<void> {
    if (this.failNextSave) {
      this.failNextSave = false;
      throw new Error('Could not save');
    }
    this.saved = preferences;
  }
}
