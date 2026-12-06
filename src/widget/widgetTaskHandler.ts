import { type WidgetTaskHandler } from 'react-native-android-widget';

import { renderTodayWidget } from './renderTodayWidget';
import { loadWidgetContent, type WidgetSources } from './widgetContent';

/**
 * Answers Android when a widget is added, resized, or due its regular refresh (at most every 30
 * minutes, which also turns the list over soon after midnight). It runs in the background, often
 * with the app closed. Taps open the app without coming here.
 */
const DRAWN_ON = new Set(['WIDGET_ADDED', 'WIDGET_UPDATE', 'WIDGET_RESIZED']);

export function widgetTaskHandler(sources: () => WidgetSources): WidgetTaskHandler {
  return async ({ widgetInfo, widgetAction, renderWidget }) => {
    if (!DRAWN_ON.has(widgetAction)) return;
    try {
      renderWidget(renderTodayWidget(await loadWidgetContent(sources()), widgetInfo.height));
    } catch (caught) {
      console.warn('Could not load the day for the widget', caught);
      // A new widget needs something drawn; one already showing keeps its last list.
      if (widgetAction === 'WIDGET_ADDED') {
        renderWidget(renderTodayWidget({ status: 'unavailable' }, widgetInfo.height));
      }
    }
  };
}
