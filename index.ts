// The app's entry point: Expo Router, plus the background task that draws the Android
// home-screen widget, which must be registered before the app or the widget starts it.
import 'expo-router/entry';

import { Platform } from 'react-native';
import { registerWidgetTaskHandler } from 'react-native-android-widget';

import { widgetSources } from '@/widget/widgetSources';
import { widgetTaskHandler } from '@/widget/widgetTaskHandler';

if (Platform.OS === 'android') registerWidgetTaskHandler(widgetTaskHandler(widgetSources));
