// The widget library's tree builder isn't exported from its main entry; see buildTree.ts.
declare module 'react-native-android-widget/lib/commonjs/api/build-widget-tree' {
  export function buildWidgetTree(element: React.JSX.Element): unknown;
}
