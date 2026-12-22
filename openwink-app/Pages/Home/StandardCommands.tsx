import { Platform, View } from "react-native";
import { Button, Column, Host, Row, ScrollView, Text } from "@expo/ui";
import { buttonStyle, controlSize, font, foregroundStyle, frame, lineLimit, minimumScaleFactor, multilineTextAlignment, padding } from "@expo/ui/swift-ui/modifiers";
import { fillMaxWidth, weight } from "@expo/ui/jetpack-compose/modifiers";
import { FilledTonalButton } from "@expo/ui/jetpack-compose";

import { useColorTheme } from "../../hooks/useColorTheme";
import {
  DEFAULT_COMMAND_DATA,
  DEFAULT_WINK_DATA,
  MACRO_DATA,
} from "../../helper/Constants";
import { MiataHeadlights } from "../../Components";
import { useBleMonitor } from "../../Providers/BleMonitorProvider";
import { useBleCommand } from "../../Providers/BleCommandProvider";
import { useBleConnection } from "../../Providers/BleConnectionProvider";



export function StandardCommands() {
  const { colorTheme, theme, themeName } = useColorTheme();

  const {
    isConnected: deviceConnected
  } = useBleConnection();

  const {
    sendDefaultCommand,
    sendSleepyEye,
    sendSyncCommand,
  } = useBleCommand();

  const {
    headlightsBusy,
    isSleepyEyeActive,
    leftStatus,
    rightStatus,
  } = useBleMonitor();

  const canSendMainCommands =
    deviceConnected && !headlightsBusy;

  const canResetHeadlightPositions =
    deviceConnected && !headlightsBusy && isSleepyEyeActive;

  // ios stretches with a flexible frame, compose with weight
  const fill = Platform.OS === "ios" ? [frame({ maxWidth: Infinity })] : [weight(1)];
  const gap = Platform.OS === "ios" ? 8 : 10;
  const sectionTitle = (title: string, top = 0) => Platform.OS === "ios" ?
    <Text modifiers={[font({ textStyle: "headline" }), foregroundStyle({ type: "hierarchical", style: "secondary" }), padding({ top, leading: 4 })]}>{title}</Text>
    : <Text textStyle={{ fontSize: 15, fontWeight: "600", color: colorTheme.headerTextColor }}>{title}</Text>;
  // compose takes the button colours from the theme, ios keeps glass with a label colour that reads on it
  const commandButton = (name: string, onPress: () => void, disabled: boolean) => Platform.OS === "android" ?
    <FilledTonalButton
      key={name}
      onClick={onPress}
      enabled={!disabled}
      modifiers={[fillMaxWidth()]}
      colors={{
        containerColor: colorTheme.backgroundSecondaryColor,
        contentColor: colorTheme.headerTextColor,
        disabledContainerColor: `${colorTheme.textColor}1F`,
        disabledContentColor: `${colorTheme.textColor}61`,
      }}
    >
      <Text>{name}</Text>
    </FilledTonalButton>
    : <Button
      key={name}
      style={{ width: "100%" }}
      modifiers={[buttonStyle("glass"), controlSize("large")]}
      onPress={onPress}
      disabled={disabled}
    >
      <Text
        modifiers={[
          frame({ maxWidth: Infinity }),
          // the glass button keeps wide side insets that a third of a small screen can not spare
          padding({ horizontal: -8 }),
          lineLimit(2),
          multilineTextAlignment("center"),
          minimumScaleFactor(0.8),
          foregroundStyle(disabled ? { type: "hierarchical", style: "tertiary" } : colorTheme.headerTextColor),
        ]}
      >
        {name}
      </Text>
    </Button>;

  return (
    <View style={[theme.container, Platform.OS === "ios" && { paddingBottom: 0 }]}>
      <MiataHeadlights
        leftStatus={leftStatus}
        rightStatus={rightStatus}
      />

      <Host
        style={Platform.OS === "ios" ? { flex: 1, alignSelf: "stretch", marginHorizontal: -15 } : { flex: 1, width: "100%" }}
        colorScheme={themeName === "crystalWhite" ? "light" : "dark"}
        seedColor={colorTheme.buttonColor}
      >
        <ScrollView showsIndicators={false}>
          <Column spacing={24} style={{ width: "100%", paddingVertical: 12, paddingHorizontal: Platform.OS === "ios" ? 20 : 0 }}>

            <Column spacing={gap}>
              {sectionTitle("Manual")}

              <Row spacing={gap}>
                {DEFAULT_COMMAND_DATA.map((row, i) => (
                  <Column spacing={gap} modifiers={fill} key={i}>
                    {row.map((val) => commandButton(val.name, () => sendDefaultCommand(val.value), !canSendMainCommands))}
                  </Column>
                ))}
              </Row>
            </Column>

            <Column spacing={gap}>
              {sectionTitle("Winks")}

              <Row spacing={gap}>
                {DEFAULT_WINK_DATA.map((row) => (
                  <Column modifiers={fill} key={row.value}>
                    {commandButton(row.name, () => sendDefaultCommand(row.value), (!deviceConnected || headlightsBusy))}
                  </Column>
                ))}
              </Row>
            </Column>

            {/* SECTION: MACROS */}

            <Column spacing={gap} style={Platform.OS === "android" ? { width: "100%" } : undefined}>
              {sectionTitle("Macros")}

              <Row spacing={gap}>
                {
                  MACRO_DATA.map((side_data, i) => (
                    <Column spacing={gap} modifiers={fill} key={i === 0 ? "Left" : "Right"}>
                      {
                        side_data.map((cmd) => commandButton(cmd.name, () => sendDefaultCommand(cmd.command), !canSendMainCommands))
                      }
                    </Column>
                  ))
                }
              </Row>

              {
                // ios splits the sleepy pair into its own group instead of a line
                Platform.OS === "ios" ?
                  sectionTitle("Sleepy Eye", 16)
                  : <Row style={{ width: "100%", height: 1, backgroundColor: colorTheme.disabledButtonColor, opacity: 0.5 }} />
              }

              <Row spacing={gap}>
                <Column modifiers={fill}>
                  {commandButton("Sleepy Eye", sendSleepyEye, !canSendMainCommands)}
                </Column>

                <Column modifiers={fill}>
                  {commandButton("Reset Sleepy", sendSyncCommand, !canResetHeadlightPositions)}
                </Column>
              </Row>
            </Column>

          </Column>
        </ScrollView>
      </Host>
    </View>
  );
}
