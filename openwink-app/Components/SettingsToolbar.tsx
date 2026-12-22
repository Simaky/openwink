import { Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, Column, Host, Row, Text } from "@expo/ui";
import { buttonStyle, controlSize, foregroundStyle, frame, lineLimit, minimumScaleFactor } from "@expo/ui/swift-ui/modifiers";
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
  // ios uses prominent glass for the main action and regular glass with a readable label for the rest
  const toolbarButton = (primary: boolean) => Platform.OS === "ios" ? [buttonStyle(primary ? "glassProminent" : "glass"), controlSize("large")] : undefined;
  const toolbarLabel = (primary: boolean, off?: boolean) => Platform.OS === "ios" ? [frame({ maxWidth: Infinity }), lineLimit(1), minimumScaleFactor(0.7), foregroundStyle(off ? { type: "hierarchical", style: "tertiary" } : primary ? colorTheme.buttonTextColor : colorTheme.headerTextColor)] : undefined;
  // compose takes the button colours from the theme
  const toolbarColors = (primary: boolean) => ({
    containerColor: primary ? colorTheme.buttonColor : colorTheme.backgroundSecondaryColor,
    contentColor: primary ? colorTheme.buttonTextColor : colorTheme.headerTextColor,
    disabledContainerColor: `${colorTheme.textColor}1F`,
    disabledContentColor: `${colorTheme.textColor}61`,
  });

  return (
    <View
      pointerEvents="box-none"
      style={{
        // the glass buttons float over the list on ios
        position: Platform.OS === "ios" ? "absolute" : "relative",
        bottom: 0,
        left: 0,
        right: 0,
        padding: Platform.OS === "ios" ? 20 : 15,
        paddingBottom: 10 + insets.bottom,
        backgroundColor: Platform.OS === "ios" ? undefined : colorTheme.backgroundPrimaryColor,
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
                    modifiers={toolbarButton(false)}
                    disabled={disabled}
                    onPress={reset}
                  >
                    <Text modifiers={toolbarLabel(false, disabled)}>{resetText}</Text>
                  </Button>
                </Column>

                <Column modifiers={fill}>
                  <Button
                    style={{ width: "100%" }}
                    modifiers={toolbarButton(true)}
                    disabled={disabled}
                    onPress={save}
                  >
                    <Text modifiers={toolbarLabel(true, disabled)}>{saveText}</Text>
                  </Button>
                </Column>
              </>
          }
        </Row>
      </Host>
    </View>
  )
}