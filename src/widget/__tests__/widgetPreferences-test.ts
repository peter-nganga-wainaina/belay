import {
  DEFAULT_WIDGET_PREFERENCES,
  isOnlyCategory,
  parseWidgetPreferences,
  widgetSummary,
  withCategory,
} from '../widgetPreferences';

const only = (category: 'tasks' | 'habits' | 'goalSteps') => ({
  tasks: false,
  habits: false,
  goalSteps: false,
  [category]: true,
});

test('the widget starts with to-dos and habits', () => {
  expect(DEFAULT_WIDGET_PREFERENCES).toEqual({ tasks: true, habits: true, goalSteps: false });
});

test('a list can be turned on and off', () => {
  const withSteps = withCategory(DEFAULT_WIDGET_PREFERENCES, 'goalSteps', true);
  expect(withSteps).toEqual({ tasks: true, habits: true, goalSteps: true });
  expect(withCategory(withSteps, 'tasks', false)).toEqual({
    tasks: false,
    habits: true,
    goalSteps: true,
  });
});

test('the last list left on stays on', () => {
  const habitsOnly = only('habits');
  expect(withCategory(habitsOnly, 'habits', false)).toBe(habitsOnly);
  expect(isOnlyCategory(habitsOnly, 'habits')).toBe(true);
  expect(isOnlyCategory(habitsOnly, 'tasks')).toBe(false);
  expect(isOnlyCategory(DEFAULT_WIDGET_PREFERENCES, 'habits')).toBe(false);
});

test('the summary names the lists in order', () => {
  expect(widgetSummary(DEFAULT_WIDGET_PREFERENCES)).toBe('To-dos and habits');
  expect(widgetSummary(only('habits'))).toBe('Habits');
  expect(widgetSummary(only('goalSteps'))).toBe('Goal steps');
  expect(widgetSummary({ tasks: true, habits: true, goalSteps: true })).toBe(
    'To-dos, habits and goal steps',
  );
});

test('saved preferences are read back', () => {
  expect(parseWidgetPreferences('{"tasks":false,"habits":true,"goalSteps":true}')).toEqual({
    tasks: false,
    habits: true,
    goalSteps: true,
  });
});

test('missing, malformed or all-off preferences fall back to the defaults', () => {
  expect(parseWidgetPreferences(null)).toBe(DEFAULT_WIDGET_PREFERENCES);
  expect(parseWidgetPreferences('not json')).toBe(DEFAULT_WIDGET_PREFERENCES);
  expect(parseWidgetPreferences('42')).toBe(DEFAULT_WIDGET_PREFERENCES);
  expect(parseWidgetPreferences('{"tasks":false,"habits":false,"goalSteps":false}')).toBe(
    DEFAULT_WIDGET_PREFERENCES,
  );
  // A field that's missing or the wrong type takes its default.
  expect(parseWidgetPreferences('{"tasks":"yes","goalSteps":true}')).toEqual({
    tasks: true,
    habits: true,
    goalSteps: true,
  });
});
