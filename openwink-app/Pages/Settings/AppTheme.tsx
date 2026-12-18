import { Platform, Text, View } from "react-native";
import IonIcons from "@expo/vector-icons/Ionicons";
import { FieldGroup, Host, ListItem, RNHostView } from "@expo/ui";
import { foregroundStyle, listRowBackground, scrollContentBackground } from "@expo/ui/swift-ui/modifiers";

import { useColorTheme } from "../../hooks/useColorTheme";
import { ColorTheme } from "../../helper/Constants";

export function AppTheme() {
  const {
    colorTheme,
    themeName,
    theme,
    setTheme,
    reset,
  } = useColorTheme();

  // ios wraps row icons itself, compose stretches them unless hosted
  const hostIcon = (icon: React.ReactElement) => Platform.OS === "android" ? <RNHostView matchContents>{icon}</RNHostView> : icon;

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
        <FieldGroup.Section>
          {/* Example text/items */}
          <FieldGroup.SectionHeader>
            <RNHostView matchContents={{ vertical: true }}>
              <View style={[theme.contentContainer, { rowGap: 10, marginBottom: 10 }]}>

                <Text style={theme.subSettingHeaderText}>
                  Header Text
                </Text>
                <Text style={theme.text}>
                  This is an example of what header text, body text, and buttons will look like throughout the app with different themes applied.
                </Text>
              </View>
            </RNHostView>
          </FieldGroup.SectionHeader>

          {
            ColorTheme.themeKeys.map((themeKey) =>
              <ListItem
                key={themeKey}
                trailing={hostIcon(<IonIcons name={themeKey === themeName ? "checkmark-circle" : "ellipse-outline"} size={22} color={themeKey === themeName ? ColorTheme[themeKey].buttonTextColor : colorTheme.headerTextColor} />)}
                onPress={() => {
                  setTheme(themeKey);
                }}
                modifiers={Platform.OS === "ios" ? [listRowBackground(themeKey === themeName ? ColorTheme[themeKey].buttonColor : colorTheme.backgroundSecondaryColor), ...(themeKey === themeName ? [foregroundStyle(ColorTheme[themeKey].buttonTextColor)] : [])] : undefined}
                colors={{ containerColor: themeKey === themeName ? ColorTheme[themeKey].buttonColor : colorTheme.backgroundSecondaryColor, contentColor: themeKey === themeName ? ColorTheme[themeKey].buttonTextColor : undefined }}
              >
                {ColorTheme.themeNames[themeKey]}
              </ListItem>
            )
          }
        </FieldGroup.Section>

        <FieldGroup.Section>
          <ListItem
            onPress={() => reset()}
            leading={hostIcon(<IonIcons name="refresh-outline" color={colorTheme.headerTextColor} size={24} />)}
            modifiers={Platform.OS === "ios" ? [listRowBackground(colorTheme.backgroundSecondaryColor)] : undefined}
            colors={{ containerColor: colorTheme.backgroundSecondaryColor }}
          >
            Reset Theme
          </ListItem>
        </FieldGroup.Section>
      </FieldGroup>
    </Host>
  )
}