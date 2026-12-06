// The widget library turns widget JSX into the tree it sends to Android with this function. It
// isn't part of the library's public API, so it's reached into here, for tests and previews only.
import { buildWidgetTree } from 'react-native-android-widget/lib/commonjs/api/build-widget-tree';

import { type WidgetTreeNode } from './widgetTreeHtml';

/** The tree Android would be sent for `element`. Throws for a tree Android can't draw. */
export function widgetTree(element: React.JSX.Element): WidgetTreeNode {
  return buildWidgetTree(element) as unknown as WidgetTreeNode;
}
