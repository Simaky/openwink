import { Image, Platform, Text } from "react-native";
import { AccordionDropdown } from "../../../../Components";
import { useColorTheme } from "../../../../hooks/useColorTheme";

export function CustomButton() {
  const { colorTheme } = useColorTheme();
  return (
    <AccordionDropdown
      key={"button"}
      headerText="Custom Retractor Button"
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
            The Custom Retractor Button settings allow you to customize the behaviors of the OEM retractor button located on the dash of the car.
          </Text>

          <Text
            style={{
              color: `${colorTheme.headerTextColor}99`,
              width: "100%",
              textAlign: "left",
              fontSize: 15,
            }}
          >
            To change these settings, navigate to "Settings" → "Module Settings" → "Customize Button Actions".{"\n"}
            {"    "}Customizations can be enabled or disabled, allowing for OEM behavior of the retractor button, and disabling all customization logic, except for reset sequences.{"\n"}
            {"    "}Headlight bypass allows for use of button customizations while the car's headlights are turned on. While enabled, all actions return to the "Up" position for safety reasons. This should not be used at night.
          </Text>

          {
            Platform.OS === "android" ?
              <Image
                source={require("../../../../assets/help/android/CustomButtonAndBypass.png")}
                style={{ width: "100%", height: undefined, aspectRatio: 720 / 403, borderRadius: 16, borderWidth: 1, borderColor: `${colorTheme.textColor}26` }}
              />
              : <Image
                source={require("../../../../assets/help/ios/CustomButtonAndBypass.png")}
                style={{ width: "100%", minWidth: 240, height: undefined, aspectRatio: 720 / 328, borderRadius: 16, borderWidth: 1, borderColor: `${colorTheme.textColor}26` }}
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
            Press Interval adjusts the maximum time between button presses before an action is executed. Lower delays mean a more responsive button when the sequence is finished, but must be executed faster. A higher delay means it is easier to execute, but has a higher execution lag when finished. A middle ground of ~400 to 500ms is recommended.
          </Text>

          {
            Platform.OS === "android" ?
              <Image
                source={require("../../../../assets/help/android/EditPressInterval.png")}
                style={{ width: "100%", height: undefined, aspectRatio: 720 / 265, borderRadius: 16, borderWidth: 1, borderColor: `${colorTheme.textColor}26` }}
              />
              : <Image
                source={require("../../../../assets/help/ios/EditPressInterval.png")}
                style={{ width: "100%", minWidth: 240, height: undefined, aspectRatio: 720 / 220, borderRadius: 16, borderWidth: 1, borderColor: `${colorTheme.textColor}26` }}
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
            The last section on this page allows you to view, edit/delete, and create new button actions. To view, edit, or delete an action, press on the "Edit" section. To add a new action, press the "Add Action" button. It will automatically add the next action in sequence. You are able to save actions up to nine (9) presses in a row.
          </Text>

          {
            Platform.OS === "android" ?
              <Image
                source={require("../../../../assets/help/android/ButtonActionsList.png")}
                style={{ width: "100%", height: undefined, aspectRatio: 720 / 792, borderRadius: 16, borderWidth: 1, borderColor: `${colorTheme.textColor}26` }}
              />
              : <Image
                source={require("../../../../assets/help/ios/ButtonActionsList.png")}
                style={{ width: "100%", minWidth: 240, height: undefined, aspectRatio: 720 / 730, borderRadius: 16, borderWidth: 1, borderColor: `${colorTheme.textColor}26` }}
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
            After pressing "Add Action" or "Edit", you will see the following customization panel. If you prefer to keep things simpler, you can choose from one of the many pre-defined Single Actions, ranging from Left Wink to Sleepy Eye.{"\n"}
            If you want more customization, you can create a custom command and set your button action to run the custom command when executed.
          </Text>

          {
            Platform.OS === "android" ?
              <Image
                source={require("../../../../assets/help/android/CustomButtonActionPanel.png")}
                style={{ width: "100%", height: undefined, aspectRatio: 720 / 697, borderRadius: 16, borderWidth: 1, borderColor: `${colorTheme.textColor}26` }}
              />
              : <Image
                source={require("../../../../assets/help/ios/CustomButtonActionPanel.png")}
                style={{ width: "100%", minWidth: 240, height: undefined, aspectRatio: 720 / 602, borderRadius: 16, borderWidth: 1, borderColor: `${colorTheme.textColor}26` }}
              />
          }
        </>
      }
    />
  )
}