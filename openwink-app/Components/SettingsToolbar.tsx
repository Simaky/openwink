import { Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, Column, Host, Row, Text } from "@expo/ui";
import { controlSize, frame } from "@expo/ui/swift-ui/modifiers";
import { weight } from "@expo/ui/jetpack-compose/modifiers";
import { Button as ComposeButton, FilledTonalButton } from "@expo/ui/jetpack-compose";
import { useColorTheme } from "../hooks/useColorTheme";


interface ISettingsToolbar {
  reset: () => void;
  save: () => void;
  resetText: string;
  saveText: string;
  disabled: boolean;
}
export function SettingsToolbar({
  disabled,
  reset,
  resetText,
  save,
  saveText,
}: ISettingsToolbar) {
  const { colorTheme, themeName } = useColorTheme();
  const insets = useSafeAreaInsets();

  // ios stretches with a flexible frame, compose with weight
  const fill = Platform.OS === "ios" ? [frame({ maxWidth: Infinity })] : [weight(1)];
  const toolbarButton = Platform.OS === "ios" ? [controlSize("large")] : undefined;
  const toolbarLabel = Platform.OS === "ios" ? [frame({ maxWidth: Infinity })] : undefined;
  // compose takes the button colours from the theme
  const toolbarColors = (primary: boolean) => ({
    containerColor: primary ? colorTheme.buttonColor : colorTheme.backgroundSecondaryColor,
    contentColor: primary ? colorTheme.buttonTextColor : colorTheme.headerTextColor,
    disabledContainerColor: `${colorTheme.textColor}1F`,
    disabledContentColor: `${colorTheme.textColor}61`,
  });

  return (
    <View
      style={{
        padding: 15,
        paddingBottom: 10 + insets.bottom,
        backgroundColor: colorTheme.backgroundPrimaryColor,
      }}>
      <Host
        matchContents={{ vertical: true }}
        colorScheme={themeName === "crystalWhite" ? "light" : "dark"}
        seedColor={colorTheme.buttonColor}
      >
        <Row spacing={10}>
          {
            Platform.OS === "android" ?
              <>
                <FilledTonalButton modifiers={fill} enabled={!disabled} onClick={reset} colors={toolbarColors(false)}>
                  <Text>{resetText}</Text>
                </FilledTonalButton>
                <ComposeButton modifiers={fill} enabled={!disabled} onClick={save} colors={toolbarColors(true)}>
                  <Text>{saveText}</Text>
                </ComposeButton>
              </>
              : <>
                <Column modifiers={fill}>
                  <Button
                    variant="outlined"
                    style={{ width: "100%" }}
                    modifiers={toolbarButton}
                    disabled={disabled}
                    onPress={reset}
                  >
                    <Text modifiers={toolbarLabel}>{resetText}</Text>
                  </Button>
                </Column>

                <Column modifiers={fill}>
                  <Button
                    style={{ width: "100%" }}
                    modifiers={toolbarButton}
                    disabled={disabled}
                    onPress={save}
                  >
                    <Text modifiers={toolbarLabel}>{saveText}</Text>
                  </Button>
                </Column>
              </>
          }
        </Row>
      </Host>
    </View>
  )
}