import { Tabs } from 'expo-router';
import { useTheme } from '@/theme/theme';

export default function TabsLayout() {
  const t = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: t.colors.surface },
        headerTintColor: t.colors.ink,
        headerShadowVisible: false,
        headerTitleAlign: 'left',
        tabBarStyle: { backgroundColor: t.colors.surface, borderTopColor: t.colors.line },
        tabBarActiveTintColor: t.colors.ink,
        tabBarInactiveTintColor: t.colors.inkMuted,
        sceneStyle: { backgroundColor: t.colors.surface },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Today' }} />
      <Tabs.Screen name="wardrobe" options={{ title: 'Wardrobe' }} />
      <Tabs.Screen name="buy-next" options={{ title: 'Buy next' }} />
      <Tabs.Screen name="me" options={{ title: 'Me' }} />
    </Tabs>
  );
}
