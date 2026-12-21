import { Platform } from "react-native"
import { useNavigation, useRoute } from "@react-navigation/native";
import IonIcons from "@expo/vector-icons/Ionicons";
import { FieldGroup, Host, ListItem, RNHostView } from "@expo/ui";
import { font, foregroundStyle, listRowBackground, listRowInsets, scrollContentBackground, scrollEdgeEffectStyle } from "@expo/ui/swift-ui/modifiers";
import { Image, Text } from "@expo/ui/swift-ui";

import { useColorTheme } from "../../hooks/useColorTheme";
import { AboutFooter } from "../../Components";
import { SETTINGS_DATA } from "../../helper/Constants";

export function Settings() {

  const { colorTheme, themeName } = useColorTheme();

  const navigate = useNavigation();
  const route = useRoute();

  const rowBackground = Platform.OS === "ios" ? [listRowBackground(colorTheme.backgroundSecondaryColor)] : undefined;
  const rowColors = { containerColor: colorTheme.backgroundSecondaryColor };
  // ios wraps row icons itself, compose stretches them unless hosted
  const hostIcon = (icon: React.ReactElement) => Platform.OS === "android" ? <RNHostView matchContents>{icon}</RNHostView> : icon;
  // ios gets the system disclosure chevron
  const chevron = Platform.OS === "ios" ?
    <Image systemName="chevron.right" modifiers={[font({ textStyle: "footnote", weight: "semibold" }), foregroundStyle({ type: "hierarchical", style: "tertiary" })]} />
    : hostIcon(<IonIcons name="chevron-forward-outline" size={20} color={colorTheme.headerTextColor} />);

  return (
    <Host
      style={{ flex: 1 }}
      colorScheme={themeName === "crystalWhite" ? "light" : "dark"}
      seedColor={colorTheme.buttonColor}
    >
      <FieldGroup
        style={{ backgroundColor: colorTheme.backgroundPrimaryColor }}
        modifiers={Platform.OS === "ios" ? [scrollContentBackground("hidden"), scrollEdgeEffectStyle("soft", "top")] : undefined}
      >
        {
          Platform.OS === "ios" &&
          <FieldGroup.Section>
            <Text modifiers={[font({ textStyle: "largeTitle", weight: "bold" }), foregroundStyle(colorTheme.headerTextColor), listRowBackground("transparent"), listRowInsets({ leading: 0 })]}>
              Settings
            </Text>
          </FieldGroup.Section>
        }

        <FieldGroup.Section>

          {
            SETTINGS_DATA.map((c) => (
              <ListItem
                //@ts-ignore
                onPress={() => navigate.navigate(c.navigationName, { back: route.name })}
                leading={hostIcon(<IonIcons name={c.pageSymbol as any} size={24} color={colorTheme.headerTextColor} />)}
                trailing={chevron}
                modifiers={rowBackground}
                colors={rowColors}
                key={c.pageName}
              >
                {c.pageName}
              </ListItem>
            ))
          }

          <FieldGroup.SectionFooter>
            <RNHostView matchContents={{ vertical: true }}>
              <AboutFooter />
            </RNHostView>
          </FieldGroup.SectionFooter>
        </FieldGroup.Section>
      </FieldGroup>
    </Host>
  );
}