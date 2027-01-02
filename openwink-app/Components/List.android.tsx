import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LazyColumn } from "@expo/ui/jetpack-compose";
import { background, fillMaxSize } from "@expo/ui/jetpack-compose/modifiers";

import { useColorTheme } from "../hooks/useColorTheme";
import { IListProps } from "./List.ios";
import { ThemeHost } from "./ThemeHost";

export function List({ children }: IListProps) {
  const { colorTheme } = useColorTheme();
  const insets = useSafeAreaInsets();

  return (
    <ThemeHost style={{ flex: 1 }}>
      <LazyColumn
        verticalArrangement={{ spacedBy: 24 }}
        contentPadding={{ start: 16, end: 16, top: 16, bottom: 16 + insets.bottom }}
        modifiers={[fillMaxSize(), background(colorTheme.backgroundPrimaryColor)]}
      >
        {children}
      </LazyColumn>
    </ThemeHost>
  );
}