import { useEffect, useState } from "react";
import { Platform } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useIsFocused, useNavigation, useRoute } from "@react-navigation/native";
import IonIcons from "@expo/vector-icons/Ionicons";
import { FieldGroup, Host, ListItem, RNHostView } from "@expo/ui";
import { font, foregroundStyle, frame, listRowBackground, opacity, padding, scrollContentBackground, scrollEdgeEffectStyle, useScrollGeometryChange } from "@expo/ui/swift-ui/modifiers";
import { Image, ImageProps, Text as SwiftText } from "@expo/ui/swift-ui";
import Animated from "react-native-reanimated";

import { useColorTheme } from "../../hooks/useColorTheme";
import { AboutFooter, PAGE_SYMBOLS } from "../../Components";
import { SETTINGS_DATA } from "../../helper/Constants";

export function Settings() {

  const { colorTheme, themeName } = useColorTheme();
  const insets = useSafeAreaInsets();

  const navigate = useNavigation();
  const route = useRoute();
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
          Settings
        </Animated.Text>
      ),
    });
  }, [titleCollapsed, isFocused, colorTheme]);

  const rowBackground = Platform.OS === "ios" ? [listRowBackground(colorTheme.backgroundSecondaryColor)] : undefined;
  const rowColors = { containerColor: colorTheme.backgroundSecondaryColor };
  // ios wraps row icons itself, compose stretches them unless hosted
  const hostIcon = (icon: React.ReactElement<{ size: number; color: string }>, symbol?: ImageProps["systemName"]) => Platform.OS === "android" ?
    <RNHostView matchContents>{icon}</RNHostView>
    : symbol ? <Image systemName={symbol} size={icon.props.size - 3} color={icon.props.color} modifiers={[frame({ width: icon.props.size + 6, height: icon.props.size })]} /> : icon;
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
        modifiers={Platform.OS === "ios" ? [scrollContentBackground("hidden"), scrollEdgeEffectStyle("soft", "top"), titleScroll!] : undefined}
      >
        <FieldGroup.Section>
          {
            Platform.OS === "ios" && (
              <FieldGroup.SectionHeader>
                <SwiftText modifiers={[font({ textStyle: "largeTitle", weight: "bold" }), foregroundStyle(colorTheme.headerTextColor), padding({ leading: -20 }), opacity(titleCollapsed ? 0 : 1)]}>Settings</SwiftText>
              </FieldGroup.SectionHeader>
            )
          }

          {
            SETTINGS_DATA.map((c) => (
              <ListItem
                //@ts-ignore
                onPress={() => navigate.navigate(c.navigationName, { back: route.name })}
                leading={hostIcon(<IonIcons name={c.pageSymbol as any} size={24} color={colorTheme.headerTextColor} />, PAGE_SYMBOLS[c.pageSymbol!])}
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