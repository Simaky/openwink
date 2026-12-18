import { Platform } from "react-native"
import { FieldGroup, Host, ListItem } from "@expo/ui";
import { scrollContentBackground } from "@expo/ui/swift-ui/modifiers";

import { useColorTheme } from "../../hooks/useColorTheme";
import { AppUsageModules } from "./AppUsageGuide/Modules";
import { TroubleshootingModules } from "./Troubleshooting/Modules";

export function HowToUse() {

  const { colorTheme, themeName } = useColorTheme();

  // compose rows take the theme colour from a list item, swiftui rows from the modifier
  const controlRow = (control: React.ReactElement, key: string) => Platform.OS === "android" ? <ListItem colors={{ containerColor: colorTheme.backgroundSecondaryColor }} key={key}>{control}</ListItem> : control;

  return (
    <Host
      style={{ flex: 1 }}
      colorScheme={themeName === "crystalWhite" ? "light" : "dark"}
      seedColor={colorTheme.buttonColor}
    >
      <FieldGroup
        style={{ backgroundColor: colorTheme.backgroundPrimaryColor }}
        modifiers={Platform.OS === "ios" ? [scrollContentBackground("hidden")] : undefined}
      >
        <FieldGroup.Section title="App Usage">
          {
            AppUsageModules.map(({ Component, name }) => controlRow(<Component key={name} />, name))
          }
        </FieldGroup.Section>

        <FieldGroup.Section title="Troubleshooting">
          {
            TroubleshootingModules.map(({ Component, name }) => controlRow(<Component key={name} />, name))
          }
        </FieldGroup.Section>
      </FieldGroup>
    </Host>
  );
}