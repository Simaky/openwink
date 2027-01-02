import { Host } from "@expo/ui/jetpack-compose";

import { useColorTheme } from "../hooks/useColorTheme";
import { IThemeHostProps } from "./ThemeHost.ios";

// compose lists and their rows take the two surface colors from the palette
export function ThemeHost(props: IThemeHostProps) {
  const { colorTheme, themeName } = useColorTheme();

  return (
    <Host
      colorScheme={themeName === "crystalWhite" ? "light" : "dark"}
      seedColor={colorTheme.buttonColor}
      colorOverrides={{ surface: colorTheme.backgroundPrimaryColor, surfaceContainer: colorTheme.backgroundSecondaryColor }}
      {...props}
    />
  );
}