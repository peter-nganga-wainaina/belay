import { router } from 'expo-router';

import { PressButton } from '@/components/PressButton';
import { Screen } from '@/components/Screen';

export default function TodayScreen() {
  return (
    <Screen title="Today" subtitle="Your one next thing will show up here.">
      <PressButton label="Add your first to-do" onPress={() => router.push('/add')} />
      <PressButton label="Keep the streak" variant="flame" onPress={() => {}} />
      <PressButton label="Not now" variant="ghost" onPress={() => {}} />
    </Screen>
  );
}
