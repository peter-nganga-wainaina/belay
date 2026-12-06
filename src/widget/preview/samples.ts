// Example widgets for tests and for the preview pictures (npm run widget:preview).

import { type WidgetContent } from '../widgetContent';

export type WidgetSample = { name: string; content: WidgetContent; width: number; height: number };

const busyDay: WidgetContent = {
  status: 'ready',
  doneCount: 3,
  streak: 12,
  items: [
    { key: 'h1', title: 'Read 20 pages', note: 'Habit · 18:00', isUrgent: false },
    { key: 't1', title: 'Pay the electricity bill', note: 'Due today', isUrgent: true },
    { key: 'h2', title: 'Stretch', note: 'Habit · 21:30', isUrgent: false },
    { key: 't2', title: 'Draft personal statement', note: 'Due Tue', isUrgent: false },
    { key: 'h3', title: 'Go for a run', note: '1 of 3 this week', isUrgent: false },
    { key: 't3', title: 'Return library books', note: null, isUrgent: false },
  ],
};

/** A 4 × 3 widget, the size it's added at, in each state it can be in. */
export const WIDGET_SAMPLES: WidgetSample[] = [
  { name: 'busy-day', content: busyDay, width: 320, height: 250 },
  {
    name: 'all-clear',
    content: { status: 'ready', doneCount: 5, streak: 13, items: [] },
    width: 320,
    height: 250,
  },
  { name: 'signed-out', content: { status: 'signedOut' }, width: 320, height: 250 },
  { name: 'tall', content: busyDay, width: 320, height: 400 },
];
