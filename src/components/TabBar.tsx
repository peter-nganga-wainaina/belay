import { router } from 'expo-router';
import { type BottomTabBarProps } from 'expo-router/tabs';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/useTheme';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

const tabIcons: Record<string, IconName> = {
  index: 'home',
  goals: 'flag',
  together: 'people',
  settings: 'bell',
};

/**
 * The prototype's tab bar: two tabs, a raised round add button, two tabs.
 * The add button is not a tab; it opens the add sheet over whatever tab is showing.
 */
export function TabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const palette = useTheme();

  const tabs = state.routes.map((route, index) => {
    const focused = state.index === index;
    const label = descriptors[route.key].options.title ?? route.name;
    const color = focused ? palette.accent : palette.muted;
    return (
      <Pressable
        key={route.key}
        accessibilityRole="tab"
        accessibilityLabel={label}
        accessibilityState={{ selected: focused }}
        onPress={() => {
          // Same contract as the default tab bar, so tabPress listeners keep working.
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) navigateToTab(route.key);
        }}
        style={styles.tab}
      >
        <Icon name={tabIcons[route.name] ?? 'home'} color={color} />
        <AppText weight="semibold" size={11} style={{ color }}>
          {label}
        </AppText>
      </Pressable>
    );
  });

  const middle = Math.ceil(tabs.length / 2);

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: palette.ground,
          borderTopColor: palette.line,
          paddingBottom: insets.bottom,
        },
      ]}
    >
      {tabs.slice(0, middle)}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add something"
        onPress={() => router.push('/add')}
        style={({ pressed }) => [
          styles.add,
          {
            backgroundColor: palette.maroon,
            borderBottomColor: palette.maroonShadow,
            borderBottomWidth: pressed ? 0 : 5,
            marginTop: pressed ? -13 : -18,
          },
        ]}
      >
        <Icon name="plus" color={palette.onBrand} size={28} />
      </Pressable>
      {tabs.slice(middle)}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderTopWidth: 1,
    paddingTop: 8,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: 4,
    minHeight: 48,
  },
  add: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 9,
  },
});
