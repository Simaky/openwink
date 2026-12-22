import { useEffect, useState } from "react";
import { Platform } from "react-native"
import { useIsFocused, useNavigation } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FieldGroup, Host } from "@expo/ui";
import { font, foregroundStyle, opacity, padding as swiftPadding, scrollContentBackground, scrollEdgeEffectStyle, useScrollGeometryChange } from "@expo/ui/swift-ui/modifiers";
import { Text as SwiftText } from "@expo/ui/swift-ui";
import Animated from "react-native-reanimated";
import { Column, LazyColumn, Text } from "@expo/ui/jetpack-compose";
import { background, clip, fillMaxSize, fillMaxWidth, padding, Shapes } from "@expo/ui/jetpack-compose/modifiers";

import { useColorTheme } from "../../hooks/useColorTheme";
import { AppUsageModules } from "./AppUsageGuide/Modules";
import { TroubleshootingModules } from "./Troubleshooting/Modules";

export function HowToUse() {

  const { colorTheme, themeName } = useColorTheme();
  const insets = useSafeAreaInsets();
  const navigate = useNavigation();
  const isFocused = useIsFocused();
  const [titleCollapsed, setTitleCollapsed] = useState(false);
  const titleScroll = useScrollGeometryChange(({ contentOffsetY }) => setTitleCollapsed(contentOffsetY + insets.top > -14));

  useEffect(() => {
    if (Platform.OS !== "ios" || !isFocused) return;
    navigate.getParent()?.setOptions({
      headerTitle: () => (
        <Animated.Text
          accessibilityRole="header"
          accessibilityElementsHidden={!titleCollapsed}
          style={{ fontSize: 17, fontWeight: "600", color: colorTheme.headerTextColor, opacity: titleCollapsed ? 1 : 0, transitionProperty: "opacity", transitionDuration: 200 }}
        >
          Help
        </Animated.Text>
      ),
    });
  }, [titleCollapsed, isFocused, colorTheme]);

  // compose rows are clipped containers so the accordion ripple fills the whole row shape
  return (
    <Host
      style={{ flex: 1 }}
      colorScheme={themeName === "crystalWhite" ? "light" : "dark"}
      seedColor={colorTheme.buttonColor}
    >
      {
        Platform.OS === "ios" ? (
          <FieldGroup
            style={{ backgroundColor: colorTheme.backgroundPrimaryColor }}
            modifiers={[scrollContentBackground("hidden"), scrollEdgeEffectStyle("soft", "top"), titleScroll!]}
          >
            <FieldGroup.Section>
              <FieldGroup.SectionHeader>
                <SwiftText modifiers={[font({ textStyle: "largeTitle", weight: "bold" }), foregroundStyle(colorTheme.headerTextColor), swiftPadding({ leading: -20, bottom: -16 }), opacity(titleCollapsed ? 0 : 1)]}>Help</SwiftText>
              </FieldGroup.SectionHeader>
            </FieldGroup.Section>

            <FieldGroup.Section title="App Usage">
              {
                AppUsageModules.map(({ Component, name }) => <Component key={name} />)
              }
            </FieldGroup.Section>

            <FieldGroup.Section title="Troubleshooting">
              {
                TroubleshootingModules.map(({ Component, name }) => <Component key={name} />)
              }
            </FieldGroup.Section>
          </FieldGroup>
        ) : (
          <LazyColumn
            verticalArrangement={{ spacedBy: 24 }}
            contentPadding={{ start: 16, end: 16, top: 16, bottom: 16 }}
            modifiers={[fillMaxSize(), background(colorTheme.backgroundPrimaryColor)]}
          >
            <Column verticalArrangement={{ spacedBy: 4 }} modifiers={[fillMaxWidth()]}>
              <Text color={colorTheme.textColor} style={{ typography: "titleMedium" }} modifiers={[padding(16, 0, 16, 8)]}>App Usage</Text>
              <Column verticalArrangement={{ spacedBy: 2 }} modifiers={[fillMaxWidth()]}>
                {
                  AppUsageModules.map(({ Component, name }, i) => (
                    <Column
                      key={name}
                      modifiers={[
                        fillMaxWidth(),
                        clip(Shapes.RoundedCorner({ topStart: i === 0 ? 20 : 4, topEnd: i === 0 ? 20 : 4, bottomStart: i === AppUsageModules.length - 1 ? 20 : 4, bottomEnd: i === AppUsageModules.length - 1 ? 20 : 4 })),
                        background(colorTheme.backgroundSecondaryColor),
                      ]}
                    >
                      <Component />
                    </Column>
                  ))
                }
              </Column>
            </Column>

            <Column verticalArrangement={{ spacedBy: 4 }} modifiers={[fillMaxWidth()]}>
              <Text color={colorTheme.textColor} style={{ typography: "titleMedium" }} modifiers={[padding(16, 0, 16, 8)]}>Troubleshooting</Text>
              <Column verticalArrangement={{ spacedBy: 2 }} modifiers={[fillMaxWidth()]}>
                {
                  TroubleshootingModules.map(({ Component, name }, i) => (
                    <Column
                      key={name}
                      modifiers={[
                        fillMaxWidth(),
                        clip(Shapes.RoundedCorner({ topStart: i === 0 ? 20 : 4, topEnd: i === 0 ? 20 : 4, bottomStart: i === TroubleshootingModules.length - 1 ? 20 : 4, bottomEnd: i === TroubleshootingModules.length - 1 ? 20 : 4 })),
                        background(colorTheme.backgroundSecondaryColor),
                      ]}
                    >
                      <Component />
                    </Column>
                  ))
                }
              </Column>
            </Column>
          </LazyColumn>
        )
      }
    </Host>
  );
}