import { ViewStyle } from "react-native";
import { Host } from "@expo/ui";

import { useColorTheme } from "../hooks/useColorTheme";

export interface IThemeHostProps {
  style?: ViewStyle;
  matchContents?: boolean | { vertical?: boolean };
  children: React.ReactNode;
}

export function ThemeHost(props: IThemeHostProps) {
  const { colorTheme, themeName } = useColorTheme();

  return (
    <Host
      colorScheme={themeName === "crystalWhite" ? "light" : "dark"}
      seedColor={colorTheme.buttonColor}
      {...props}
    />
  );
}