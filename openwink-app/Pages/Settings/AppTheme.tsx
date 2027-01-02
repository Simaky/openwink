import { Platform, Text, View } from "react-native";
import IonIcons from "@expo/vector-icons/Ionicons";
import { FieldGroup, Host, ListItem, RNHostView } from "@expo/ui";
import { listRowBackground, scrollContentBackground } from "@expo/ui/swift-ui/modifiers";
import { Image } from "@expo/ui/swift-ui";

import { HostIcon } from "../../Components";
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
              <View style={[theme.contentContainer, { rowGap: 10, marginTop: Platform.OS === "ios" ? 16 : 0, marginBottom: 10 }]}>

                <Text style={[theme.subSettingHeaderText, Platform.OS === "ios" && { fontFamily: "System", fontWeight: "700" }]}>
                  Header Text
                </Text>
                <Text style={[theme.text, Platform.OS === "ios" && { fontFamily: "System" }]}>
                  This is an example of what header text, body text, and buttons will look like throughout the app with different themes applied.
                </Text>
              </View>
            </RNHostView>
          </FieldGroup.SectionHeader>

          {
            ColorTheme.themeKeys.map((themeKey) =>
              <ListItem
                key={themeKey}
                leading={Platform.OS === "ios" ? <Image systemName="circle.fill" size={24} color={ColorTheme[themeKey].buttonColor} /> : undefined}
                trailing={Platform.OS === "ios" ?
                  themeKey === themeName ? <Image systemName="checkmark" color={colorTheme.headerTextColor} /> : undefined
                  : <HostIcon><IonIcons name={themeKey === themeName ? "checkmark-circle" : "ellipse-outline"} size={22} color={themeKey === themeName ? ColorTheme[themeKey].buttonTextColor : colorTheme.headerTextColor} /></HostIcon>}
                onPress={() => {
                  setTheme(themeKey);
                }}
                modifiers={Platform.OS === "ios" ? [listRowBackground(colorTheme.backgroundSecondaryColor)] : undefined}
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
            leading={<HostIcon symbol="arrow.counterclockwise"><IonIcons name="refresh-outline" color={colorTheme.headerTextColor} size={24} /></HostIcon>}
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