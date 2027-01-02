import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Row } from "@expo/ui";

import { useColorTheme } from "../hooks/useColorTheme";
import { ThemeHost } from "./ThemeHost";

export interface IBottomToolbarProps {
  children: React.ReactNode;
}

export function BottomToolbar({ children }: IBottomToolbarProps) {
  const { theme } = useColorTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      pointerEvents="box-none"
      style={[theme.screenInset, {
        zIndex: 10,
        position: "absolute",
        bottom: 0,
        left: 0,
        right: 0,
        paddingTop: 20,
        paddingBottom: 10 + insets.bottom,
      }]}
    >
      <ThemeHost matchContents={{ vertical: true }}>
        <Row spacing={10}>
          {children}
        </Row>
      </ThemeHost>
    </View>
  );
}