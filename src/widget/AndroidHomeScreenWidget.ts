import { getWidgetInfo, requestWidgetUpdate } from 'react-native-android-widget';

import { type HomeScreenWidget } from './HomeScreenWidget';
import { renderTodayWidget } from './renderTodayWidget';
import { WIDGET_NAME } from './TodayWidget';
import { loadWidgetContent, type WidgetSources } from './widgetContent';

/** Redraws Belay's widgets from inside the app, after a change the user just made. */
export class AndroidHomeScreenWidget implements HomeScreenWidget {
  readonly isAvailable = true;

  constructor(private readonly sources: WidgetSources) {}

  async refresh(): Promise<void> {
    // Most phones have no widget added, so nothing is loaded for them.
    if ((await getWidgetInfo(WIDGET_NAME)).length === 0) return;
    let content;
    try {
      content = await loadWidgetContent(this.sources);
    } catch (caught) {
      console.warn('Could not load the day for the widget; it keeps what it shows', caught);
      return;
    }
    await requestWidgetUpdate({
      widgetName: WIDGET_NAME,
      renderWidget: (info) => renderTodayWidget(content, info.height),
    });
  }
}
