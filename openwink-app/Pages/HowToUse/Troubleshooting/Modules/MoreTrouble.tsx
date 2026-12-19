import { Linking, Platform, Text } from "react-native";
import { Host } from "@expo/ui";
import { Button as SwiftButton, Text as SwiftText, VStack } from "@expo/ui/swift-ui";
import { buttonStyle, controlSize, foregroundStyle, frame } from "@expo/ui/swift-ui/modifiers";
import { Button as ComposeButton, FilledTonalButton, FlowRow, Text as ComposeText } from "@expo/ui/jetpack-compose";
import { AccordionDropdown } from "../../../../Components";
import { useColorTheme } from "../../../../hooks/useColorTheme";
export function MoreTrouble() {
  const { colorTheme, themeName } = useColorTheme();
  return (
    <AccordionDropdown
      headerText="Still Having Trouble?"
      dropdown={
        <>
          <Text
            style={{
              color: `${colorTheme.headerTextColor}99`,
              width: "100%",
              textAlign: "left",
              fontSize: 15,
            }}
          >
            Still having trouble or your issue isn't mentioned here? Many problems are solved by a reset or restart of the module. If you still need more help, you can contact us below.
          </Text>


          <Host
            matchContents={{ vertical: true }}
            style={{ width: "100%" }}
            colorScheme={themeName === "crystalWhite" ? "light" : "dark"}
            seedColor={colorTheme.buttonColor}
          >
            {
              Platform.OS === "ios" ? (
                <VStack spacing={8}>
                  <SwiftButton
                    modifiers={[buttonStyle("glass"), controlSize("large")]}
                    onPress={() => {
                      // TBA
                    }}
                  >
                    <SwiftText modifiers={[foregroundStyle(colorTheme.headerTextColor), frame({ maxWidth: Infinity })]}>Contact Us</SwiftText>
                  </SwiftButton>
                  <SwiftButton
                    modifiers={[buttonStyle("glassProminent"), controlSize("large")]}
                    onPress={() => Linking.openURL("https://github.com/seasaltsaige/openwink/issues/new")}
                  >
                    <SwiftText modifiers={[foregroundStyle(colorTheme.buttonTextColor), frame({ maxWidth: Infinity })]}>Submit an Issue</SwiftText>
                  </SwiftButton>
                </VStack>
              ) : (
                <FlowRow horizontalArrangement={{ spacedBy: 8 }} verticalArrangement={{ spacedBy: 8 }}>
                  <FilledTonalButton
                    onClick={() => {
                      // TBA
                    }}
                  >
                    <ComposeText>Contact Us</ComposeText>
                  </FilledTonalButton>
                  <ComposeButton
                    onClick={() => Linking.openURL("https://github.com/seasaltsaige/openwink/issues/new")}
                    colors={{ containerColor: colorTheme.buttonColor, contentColor: colorTheme.buttonTextColor }}
                  >
                    <ComposeText>Submit an Issue</ComposeText>
                  </ComposeButton>
                </FlowRow>
              )
            }
          </Host>

        </>
      }
      key={"more_trouble"}
    />
  )
}