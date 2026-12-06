import { type WidgetRepresentation } from 'react-native-android-widget';

import { TodayWidget } from './TodayWidget';
import { type WidgetContent } from './widgetContent';

/** The widget in both colour schemes; Android picks the one matching the phone's theme. */
export function renderTodayWidget(content: WidgetContent, height: number): WidgetRepresentation {
  return {
    light: <TodayWidget content={content} scheme="light" height={height} />,
    dark: <TodayWidget content={content} scheme="dark" height={height} />,
  };
}
