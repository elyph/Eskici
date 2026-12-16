import { Tabs } from "expo-router";
import { View } from "react-native";
import { useTranslation } from "react-i18next";

import { IntroGuide } from "@/ui/IntroGuide";
import { TitleScreen, useTitle } from "@/ui/TitleScreen";
import { TabIcon, type TabName } from "@/ui/TabIcon";
import { colors, fonts } from "@/ui/theme";

const TABS: { route: string; name: TabName }[] = [
  { route: "index", name: "stall" },
  { route: "progress", name: "progress" },
  { route: "album", name: "album" },
  { route: "settings", name: "settings" },
];

export default function TabLayout() {
  const { t } = useTranslation();
  const title = useTitle((s) => s.open);
  return (
    <View style={{ flex: 1 }}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.ink,
          tabBarInactiveTintColor: colors.tabInactive,
          tabBarActiveBackgroundColor: colors.tintGold,
          tabBarItemStyle: {
            borderRadius: 4,
            marginHorizontal: 3,
            marginVertical: 5,
          },
          tabBarStyle: {
            backgroundColor: colors.surface,
            borderTopWidth: 2,
            borderTopColor: colors.ink,
            height: 68,
          },
          tabBarLabelStyle: { fontFamily: fonts.pixelMedium, fontSize: 13 },
        }}
      >
        {TABS.map(({ route, name }) => (
          <Tabs.Screen
            key={route}
            name={route}
            options={{
              title: t(`tabs.${name}`),
              tabBarIcon: ({ focused }) => (
                <TabIcon name={name} focused={focused} />
              ),
            }}
          />
        ))}
      </Tabs>
      {/* önce başlangıç ekranı; rehber oyuna girince açılır */}
      {title ? <TitleScreen /> : <IntroGuide />}
    </View>
  );
}
