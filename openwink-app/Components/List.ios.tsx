import { useEffect, useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useIsFocused, useNavigation } from "@react-navigation/native";
import { Form, Section, Text } from "@expo/ui/swift-ui";
import { background, font, foregroundStyle, listSectionSpacing, opacity, padding, scrollContentBackground, scrollDismissesKeyboard, scrollEdgeEffectStyle, useScrollGeometryChange } from "@expo/ui/swift-ui/modifiers";
import Animated from "react-native-reanimated";

import { useColorTheme } from "../hooks/useColorTheme";
import { ThemeHost } from "./ThemeHost";

export interface IListProps {
  // large title that moves into the bar on scroll, only on ios
  title?: string;
  children: React.ReactNode;
}

export function List({
  title,
  children,
}: IListProps) {
  const { colorTheme } = useColorTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const isFocused = useIsFocused();
  const [titleCollapsed, setTitleCollapsed] = useState(false);
  const titleScroll = useScrollGeometryChange(({ contentOffsetY }) => setTitleCollapsed(contentOffsetY + insets.top > -14));

  useEffect(() => {
    if (!title || !isFocused) return;
    navigation.getParent()?.setOptions({
      headerTitle: () => (
        <Animated.Text
          accessibilityRole="header"
          accessibilityElementsHidden={!titleCollapsed}
          style={{ fontSize: 17, fontWeight: "600", color: colorTheme.headerTextColor, opacity: titleCollapsed ? 1 : 0, transitionProperty: "opacity", transitionDuration: 200 }}
        >
          {title}
        </Animated.Text>
      ),
    });
  }, [titleCollapsed, isFocused, colorTheme]);

  return (
    <ThemeHost style={{ flex: 1 }}>
      <Form
        modifiers={[
          background(colorTheme.backgroundPrimaryColor),
          scrollContentBackground("hidden"),
          scrollDismissesKeyboard("interactively"),
          ...(title ? [scrollEdgeEffectStyle("soft", "top"), titleScroll!] : []),
        ]}
      >
        {
          title &&
          <Section
            header={<Text modifiers={[font({ textStyle: "largeTitle", weight: "bold" }), foregroundStyle(colorTheme.headerTextColor), padding({ leading: -20 }), opacity(titleCollapsed ? 0 : 1)]}>{title}</Text>}
            modifiers={[listSectionSpacing(0)]}
          >
            {null}
          </Section>
        }
        {children}
      </Form>
    </ThemeHost>
  );
}