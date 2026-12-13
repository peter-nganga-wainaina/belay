import { type WidgetRepresentation } from 'react-native-android-widget';

import { TodayWidget } from './TodayWidget';
import { type WidgetContent } from './widgetContent';

/** The widget in both colour schemes; Android picks the one matching the phone's theme. */
export function renderTodayWidget(
  content: WidgetContent,
  { width, height }: { width: number; height: number },
): WidgetRepresentation {
  return {
    light: <TodayWidget content={content} scheme="light" width={width} height={height} />,
    dark: <TodayWidget content={content} scheme="dark" width={width} height={height} />,
  };
}
