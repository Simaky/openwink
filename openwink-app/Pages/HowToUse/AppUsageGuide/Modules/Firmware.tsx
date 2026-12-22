import { Image, Platform, Text } from "react-native";
import { AccordionDropdown } from "../../../../Components";
import { useColorTheme } from "../../../../hooks/useColorTheme";

export function Firmware() {
  const { colorTheme } = useColorTheme();
  return (
    <AccordionDropdown
      key={"update"}
      headerText="Firmware Updates"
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
            When a firmware update is available, in the "Updates" section on the Home screen, the firmware section will display as follows.
          </Text>
          {
            Platform.OS === "android" ?
              <Image
                source={require("../../../../assets/help/android/InstallFirmwareButton.png")}
                style={{ width: "100%", height: undefined, aspectRatio: 720 / 104, borderRadius: 16, borderWidth: 1, borderColor: `${colorTheme.textColor}26` }}
              />
              : <Image
                source={require("../../../../assets/help/ios/InstallFirmwareButton.png")}
                style={{ width: "100%", minWidth: 240, height: undefined, aspectRatio: 720 / 66, borderRadius: 16, borderWidth: 1, borderColor: `${colorTheme.textColor}26` }}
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
            Pressing on the button will initiate the update process, and the following modal will display.
          </Text>
          {
            Platform.OS === "android" ?
              <Image
                source={require("../../../../assets/help/android/FirmwareInstalling.png")}
                style={{ width: "100%", height: undefined, aspectRatio: 720 / 637, borderRadius: 16, borderWidth: 1, borderColor: `${colorTheme.textColor}26` }}
              />
              : <Image
                source={require("../../../../assets/help/ios/FirmwareInstalling.png")}
                style={{ width: "100%", minWidth: 240, height: undefined, aspectRatio: 720 / 486, borderRadius: 16, borderWidth: 1, borderColor: `${colorTheme.textColor}26` }}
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
            To ensure that the update completes successfully, remain near the car for the duration of the update.{"\n"}
            An update should take ~30 seconds to a minute, but can take longer if the connection is unstable.
          </Text>

          <Text
            style={{
              color: `${colorTheme.headerTextColor}99`,
              width: "100%",
              textAlign: "left",
              fontSize: 13,
            }}
          >
            If an update hangs or takes longer than 5 minutes to complete, try restarting the app and restarting the update procedure.
          </Text>

        </>
      }
    />
  )
}