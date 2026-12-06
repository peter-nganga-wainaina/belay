// What the home-screen widget lists. Preferences belong to the phone the widget is on, not the
// account, so they're kept on the phone. Screens depend on WidgetPreferencesStore, never on
// SecureStore.

export type WidgetCategory = 'tasks' | 'habits' | 'goalSteps';

/** Which of Today's lists the widget shows. At least one is always on. */
export type WidgetPreferences = Record<WidgetCategory, boolean>;

export const DEFAULT_WIDGET_PREFERENCES: WidgetPreferences = {
  tasks: true,
  habits: true,
  goalSteps: false,
};

export const WIDGET_CATEGORIES: readonly WidgetCategory[] = ['tasks', 'habits', 'goalSteps'];

const NAMES: Record<WidgetCategory, string> = {
  tasks: 'to-dos',
  habits: 'habits',
  goalSteps: 'goal steps',
};

export interface WidgetPreferencesStore {
  /** The saved preferences, or the defaults when none are saved or they can't be read. */
  load(): Promise<WidgetPreferences>;
  save(preferences: WidgetPreferences): Promise<void>;
}

/**
 * Turns one list on or off. Turning off the only one left changes nothing, so the widget
 * always has something to show.
 */
export function withCategory(
  preferences: WidgetPreferences,
  category: WidgetCategory,
  isOn: boolean,
): WidgetPreferences {
  const next = { ...preferences, [category]: isOn };
  return WIDGET_CATEGORIES.some((each) => next[each]) ? next : preferences;
}

/** True when `category` is the only list on, so its switch can't be turned off. */
export function isOnlyCategory(preferences: WidgetPreferences, category: WidgetCategory): boolean {
  return (
    preferences[category] &&
    WIDGET_CATEGORIES.every((each) => each === category || !preferences[each])
  );
}

/** "To-dos and habits", "Habits", "To-dos, habits and goal steps". */
export function widgetSummary(preferences: WidgetPreferences): string {
  const names = WIDGET_CATEGORIES.filter((each) => preferences[each]).map((each) => NAMES[each]);
  const text =
    names.length <= 1
      ? (names[0] ?? '')
      : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * Reads saved preferences, falling back to the defaults for anything missing or malformed,
 * such as a value saved by a future version of the app.
 */
export function parseWidgetPreferences(saved: string | null): WidgetPreferences {
  if (!saved) return DEFAULT_WIDGET_PREFERENCES;
  try {
    const value: unknown = JSON.parse(saved);
    if (typeof value !== 'object' || value === null) return DEFAULT_WIDGET_PREFERENCES;
    const record = value as Record<string, unknown>;
    const parsed = Object.fromEntries(
      WIDGET_CATEGORIES.map((each) => [
        each,
        typeof record[each] === 'boolean' ? record[each] : DEFAULT_WIDGET_PREFERENCES[each],
      ]),
    ) as WidgetPreferences;
    return WIDGET_CATEGORIES.some((each) => parsed[each]) ? parsed : DEFAULT_WIDGET_PREFERENCES;
  } catch {
    return DEFAULT_WIDGET_PREFERENCES;
  }
}
