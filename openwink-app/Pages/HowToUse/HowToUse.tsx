import { Platform } from "react-native"
import { FieldGroup, Host } from "@expo/ui";
import { font, foregroundStyle, listRowBackground, listRowInsets, scrollContentBackground, scrollEdgeEffectStyle } from "@expo/ui/swift-ui/modifiers";
import { Text as SwiftText } from "@expo/ui/swift-ui";
import { Column, LazyColumn, Text } from "@expo/ui/jetpack-compose";
import { background, clip, fillMaxSize, fillMaxWidth, padding, Shapes } from "@expo/ui/jetpack-compose/modifiers";

import { useColorTheme } from "../../hooks/useColorTheme";
import { AppUsageModules } from "./AppUsageGuide/Modules";
import { TroubleshootingModules } from "./Troubleshooting/Modules";

export function HowToUse() {

  const { colorTheme, themeName } = useColorTheme();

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
            modifiers={[scrollContentBackground("hidden"), scrollEdgeEffectStyle("soft", "top")]}
          >
            <FieldGroup.Section>
              <SwiftText modifiers={[font({ textStyle: "largeTitle", weight: "bold" }), foregroundStyle(colorTheme.headerTextColor), listRowBackground("transparent"), listRowInsets({ leading: 0 })]}>
                Help
              </SwiftText>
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