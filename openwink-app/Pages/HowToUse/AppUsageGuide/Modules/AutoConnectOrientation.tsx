import { Image, Platform, Text } from "react-native";
import { AccordionDropdown } from "../../../../Components";
import { useColorTheme } from "../../../../hooks/useColorTheme";

export function AutoConnectOrientation() {
  const { colorTheme } = useColorTheme();
  return (
    <AccordionDropdown
      key={"auto_connect"}
      headerText="Auto Connect and Headlight Orientation"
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
            To enable or disable Auto Connect, or swap headlight orientation, navigate to the "Settings" page, followed by the "Module Settings" section.

          </Text>

          {
            Platform.OS === "android" ?
              <Image
                source={require("../../../../assets/help/android/AutoConnectHeadlightOrientation.png")}
                style={{ width: "100%", height: undefined, aspectRatio: 720 / 419, borderRadius: 16, borderWidth: 1, borderColor: `${colorTheme.textColor}26` }}
              />
              : <Image
                source={require("../../../../assets/help/ios/AutoConnectHeadlightOrientation.png")}
                style={{ width: "100%", minWidth: 240, height: undefined, aspectRatio: 720 / 378, borderRadius: 16, borderWidth: 1, borderColor: `${colorTheme.textColor}26` }}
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
            Auto Connect will make your phone start scanning for your wink mod when the app opens, or when the setting is enabled.
          </Text>


          <Text
            style={{
              color: `${colorTheme.headerTextColor}99`,
              width: "100%",
              textAlign: "left",
              fontSize: 15,
            }}
          >
            By default, headlight orientation is observed from inside the cabin. Enabling the orientation swap setting will switch the orientation to being referenced from in front of the vehicle.
          </Text>
        </>
      }
    />
  )
}