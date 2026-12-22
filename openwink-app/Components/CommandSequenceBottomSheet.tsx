import { Platform } from "react-native";
import Octicons from "@expo/vector-icons/Octicons";
import { BottomSheet, Column, Host, RNHostView, Row, ScrollView, Text } from "@expo/ui";
import { Button as SwiftButton, HStack, Spacer, Text as SwiftText, VStack } from "@expo/ui/swift-ui";
import { buttonBorderShape, buttonStyle, font, foregroundStyle, labelStyle, padding, tint } from "@expo/ui/swift-ui/modifiers";

import { useColorTheme } from "../hooks/useColorTheme";
import { DefaultCommandValue, DefaultCommandValueEnglish } from "../helper/Constants";
import { CommandOutput } from "../helper/Types";

const COMMAND_TYPE_COLORS: {
  [key in DefaultCommandValue | "delay"]: `#${string}`
} = {
  "1": "#4d1d46",
  "2": "#563060",
  "3": "#8f5050",
  "4": "#a84444",
  "5": "#dc7049",
  "6": "#EBB865",
  "7": "#35506e",
  "8": "#2c425b",
  "9": "#313967",
  "10": "#143f46",
  "11": "#2a695e",
  "12": "#1f4f46",
  "13": "#8d8171",
  "14": "#cbb89a",
  "15": "#6b4c2a",
  "16": "#a0522d",
  "17": "#4a4e3b",
  "18": "#7a6e8f",
  "19": "#5c4d7d",
  delay: "#3c3a3d",
}

interface ICommandSequenceBottomSheet {
  visible: boolean;
  command: CommandOutput,
  close: () => void;
}

export function CommandSequenceBottomSheet({
  visible,
  command,
  close
}: ICommandSequenceBottomSheet) {
  const { colorTheme, themeName } = useColorTheme();

  return (
    <Host
      style={{ position: "absolute" }}
      colorScheme={themeName === "crystalWhite" ? "light" : "dark"}
      seedColor={colorTheme.buttonColor}
    >
      <BottomSheet
        isPresented={visible}
        onDismiss={close}
        containerColor={Platform.OS === "android" ? colorTheme.backgroundSecondaryColor : colorTheme.backgroundPrimaryColor}
        contentPadding={0}
      >
        <Column spacing={Platform.OS === "ios" ? 20 : 16} style={{ paddingTop: Platform.OS === "ios" ? 20 : 0, paddingBottom: Platform.OS === "ios" ? 20 : 24 }}>
          {
            Platform.OS === "android" ?
              <Text style={{ paddingHorizontal: 24 }} textStyle={{ fontSize: 22, fontWeight: "400", color: colorTheme.headerTextColor }}>
                {`Command Sequence for\n${command?.name}`}
              </Text>
              : <HStack alignment="top" modifiers={[padding({ horizontal: 20 })]}>
                <VStack alignment="leading" spacing={4}>
                  <SwiftText modifiers={[font({ textStyle: "title2", weight: "bold" }), foregroundStyle(colorTheme.headerTextColor)]}>
                    Command Sequence
                  </SwiftText>
                  <SwiftText modifiers={[font({ textStyle: "subheadline" }), foregroundStyle({ type: "hierarchical", style: "secondary" })]}>
                    {command?.name}
                  </SwiftText>
                </VStack>
                <Spacer />
                <SwiftButton role="close" label="Close" systemImage="xmark" onPress={close} modifiers={[labelStyle("iconOnly"), buttonStyle("glass"), buttonBorderShape("circle"), tint(colorTheme.headerTextColor)]} />
              </HStack>
          }

          <ScrollView direction="horizontal" showsIndicators={false}>
            <Row spacing={7} alignment="center" style={{ paddingHorizontal: Platform.OS === "ios" ? 20 : 24 }}>
              {
                (command !== null && command.command! && command.command.length > 0)
                  ? (
                    command.command.map((cmdPart, index) => (
                      <Row
                        key={`${cmdPart.delay}-${cmdPart.transmitValue}-${index}`}
                        spacing={7}
                        alignment="center"
                      >
                        <Text
                          style={{
                            backgroundColor: cmdPart.delay ? COMMAND_TYPE_COLORS["delay"] : COMMAND_TYPE_COLORS[cmdPart.transmitValue!],
                            borderRadius: 100,
                            paddingHorizontal: 18,
                            paddingVertical: 7,
                          }}
                          textStyle={{ color: Platform.OS === "ios" ? "#ffffff" : colorTheme.textColor, fontSize: 17, fontWeight: "500" }}
                        >
                          {
                            cmdPart.delay ? `${cmdPart.delay} ms Delay` : DefaultCommandValueEnglish[cmdPart.transmitValue! - 1]
                          }
                        </Text>
                        {
                          index !== command.command!.length - 1 ? (
                            <RNHostView matchContents>
                              <Octicons
                                name="chevron-right"
                                size={12}
                                color={colorTheme.disabledButtonColor} />
                            </RNHostView>
                          ) : <></>
                        }
                      </Row>
                    ))
                  ) :
                  <Text textStyle={{ color: colorTheme.textColor }}>No Command Sequence Found</Text>
              }
            </Row>
          </ScrollView>
        </Column>
      </BottomSheet>
    </Host>
  )
}