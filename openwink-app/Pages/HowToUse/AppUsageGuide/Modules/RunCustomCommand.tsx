import { Image, Platform, Text } from "react-native";
import { AccordionDropdown } from "../../../../Components";
import { useColorTheme } from "../../../../hooks/useColorTheme";

export function RunCustomCommand() {
  const { colorTheme } = useColorTheme();
  return (
    <AccordionDropdown
      key={"custom_execution"}
      headerText="Running Custom Commands"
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
            To run your newly created custom command, navigate to the page labeled "Custom Commands".
          </Text>

          {
            Platform.OS === "android" ?
              <Image
                source={require("../../../../assets/help/android/RunCustomCommandButton.png")}
                style={{ width: "100%", height: undefined, aspectRatio: 720 / 106, borderRadius: 16, borderWidth: 1, borderColor: `${colorTheme.textColor}26` }}
              />
              : <Image
                source={require("../../../../assets/help/ios/RunCustomCommandButton.png")}
                style={{ width: "100%", minWidth: 240, height: undefined, aspectRatio: 720 / 96, borderRadius: 16, borderWidth: 1, borderColor: `${colorTheme.textColor}26` }}
              />
          }

          <Text
            style={{
              color: `${colorTheme.headerTextColor}99`,
              width: "100%",
              textAlign: "left",
              fontSize: 15,
            }}
          >
            On this page, you will find your newly created command and any other existing command presets. To run the command, ensure you are connected to your OpenWink Module, then simply press on the play button. To stop a command early, press the pause button.
          </Text>

          {
            Platform.OS === "android" ?
              <Image
                source={require("../../../../assets/help/android/RunCustomCommand.png")}
                style={{ width: "100%", height: undefined, aspectRatio: 720 / 450, borderRadius: 16, borderWidth: 1, borderColor: `${colorTheme.textColor}26` }}
              />
              : <Image
                source={require("../../../../assets/help/ios/RunCustomCommand.png")}
                style={{ width: "100%", minWidth: 240, height: undefined, aspectRatio: 720 / 280, borderRadius: 16, borderWidth: 1, borderColor: `${colorTheme.textColor}26` }}
              />
          }

          <Text
            style={{
              color: `${colorTheme.headerTextColor}99`,
              width: "100%",
              textAlign: "left",
              fontSize: 15,
            }}
          >
            Additionally, if you forget which command is which, press on the eye icon to view a quick reference of what the command contains.
          </Text>

          {
            Platform.OS === "android" ?
              <Image
                source={require("../../../../assets/help/android/CustomCommandSequence.png")}
                style={{ width: "100%", height: undefined, aspectRatio: 720 / 310, borderRadius: 16, borderWidth: 1, borderColor: `${colorTheme.textColor}26` }}
              />
              : <Image
                source={require("../../../../assets/help/ios/CustomCommandSequence.png")}
                style={{ width: "100%", minWidth: 240, height: undefined, aspectRatio: 720 / 222, borderRadius: 16, borderWidth: 1, borderColor: `${colorTheme.textColor}26` }}
              />
          }

        </>
      }
    />
  )
}