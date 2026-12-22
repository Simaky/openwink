import { Image, Platform, Text } from "react-native";
import { AccordionDropdown } from "../../../../Components";
import { useColorTheme } from "../../../../hooks/useColorTheme";

export function CreateCustomCommands() {
  const { colorTheme } = useColorTheme();

  return (
    <AccordionDropdown
      key={"custom_creation"}
      headerText="Creating Custom Commands"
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
            Custom Commands allow you to save a desired sequence of default commands, enabling execution of a preferred sequence in one button press.
          </Text>

          <Text
            style={{
              color: `${colorTheme.headerTextColor}99`,
              width: "100%",
              textAlign: "left",
              fontSize: 15,
            }}
          >
            To get started creating a custom command, navigate to the page "Create Custom Commands".
          </Text>
          {
            Platform.OS === "android" ?
              <Image
                source={require("../../../../assets/help/android/CreateCustomCommandButton.png")}
                style={{ width: "100%", height: undefined, aspectRatio: 720 / 106, borderRadius: 16, borderWidth: 1, borderColor: `${colorTheme.textColor}26` }}
              />
              : <Image
                source={require("../../../../assets/help/ios/CreateCustomCommandButton.png")}
                style={{ width: "100%", minWidth: 240, height: undefined, aspectRatio: 720 / 96, borderRadius: 16, borderWidth: 1, borderColor: `${colorTheme.textColor}26` }}
              />
          }

          {
            Platform.OS === "android" ?
              <Image
                source={require("../../../../assets/help/android/CreateCustomCommandMain.png")}
                style={{ width: "100%", height: undefined, aspectRatio: 720 / 781, borderRadius: 16, borderWidth: 1, borderColor: `${colorTheme.textColor}26` }}
              />
              : <Image
                source={require("../../../../assets/help/ios/CreateCustomCommandMain.png")}
                style={{ width: "100%", minWidth: 240, height: undefined, aspectRatio: 720 / 616, borderRadius: 16, borderWidth: 1, borderColor: `${colorTheme.textColor}26` }}
              />
          }

          <Text
            style={{
              color: `${colorTheme.headerTextColor}99`,
              width: "90%",
              textAlign: "left",
              fontSize: 15,
            }}
          >
            1. Command name input.{"\n\n"}
            2. Add command components, customizing your preferred sequence.{"\n\n"}
            3. Components are default commands or delays, which can be edited or reordered using the drag bars.{"\n\n"}
          </Text>

          {
            Platform.OS === "android" ?
              <Image
                source={require("../../../../assets/help/android/CreateCustomCommandToolbar.png")}
                style={{ width: "100%", height: undefined, aspectRatio: 720 / 98, borderRadius: 16, borderWidth: 1, borderColor: `${colorTheme.textColor}26` }}
              />
              : <Image
                source={require("../../../../assets/help/ios/CreateCustomCommandToolbar.png")}
                style={{ width: "100%", minWidth: 240, height: undefined, aspectRatio: 720 / 114, borderRadius: 16, borderWidth: 1, borderColor: `${colorTheme.textColor}26` }}
              />
          }

          <Text
            style={{
              color: `${colorTheme.headerTextColor}99`,
              width: "90%",
              textAlign: "left",
              fontSize: 15,
            }}
          >
            {/* Am i stupid? this is just wrong lmao */}
            1. Save your command once you have created your desired sequence.{"\n\n"}
            2. If you make a mistake, you can undo changes.{"\n\n"}
            3. If you change your mind, you are able to cancel using the {Platform.OS === "ios" ? "✕" : "discard"} button.
          </Text>
        </>
      }
    />
  )
}