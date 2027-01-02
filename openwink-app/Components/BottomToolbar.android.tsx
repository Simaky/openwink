import { Children } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Column, Row } from "@expo/ui";
import { weight } from "@expo/ui/jetpack-compose/modifiers";

import { useColorTheme } from "../hooks/useColorTheme";
import { IBottomToolbarProps } from "./BottomToolbar.ios";
import { ThemeHost } from "./ThemeHost";

export function BottomToolbar({ children }: IBottomToolbarProps) {
  const { colorTheme, theme } = useColorTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[theme.screenInset, {
        zIndex: 10,
        position: "absolute",
        bottom: 0,
        left: 0,
        right: 0,
        paddingTop: 20,
        paddingBottom: 10 + insets.bottom,
        backgroundColor: colorTheme.backgroundPrimaryColor,
      }]}
    >
      <ThemeHost matchContents={{ vertical: true }}>
        <Row spacing={10}>
          {Children.map(children, (child) => <Column modifiers={[weight(1)]}>{child}</Column>)}
        </Row>
      </ThemeHost>
    </View>
  );
}