import { Image, Platform, Text } from "react-native";
import { AccordionDropdown } from "../../../../Components";
import { useColorTheme } from "../../../../hooks/useColorTheme";

export function Connection() {
  const { colorTheme } = useColorTheme();
  return (
    <AccordionDropdown
      key={"connection"}
      headerText="Connecting to Your Module"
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
            To connect to your new OpenWink Module,
            ensure you are close to your car
            — the closer the better —
            then navigate to the home screen,
            and press the first button labeled "Scan for Wink Module".
          </Text>

          {
            Platform.OS === "android" ?
              <Image
                source={require("../../../../assets/help/android/Connection.png")}
                style={{ width: "100%", height: undefined, aspectRatio: 720 / 106, borderRadius: 16, borderWidth: 1, borderColor: `${colorTheme.textColor}26` }}
              />
              : <Image
                source={require("../../../../assets/help/ios/Connection.png")}
                style={{ width: "100%", minWidth: 240, height: undefined, aspectRatio: 720 / 94, borderRadius: 16, borderWidth: 1, borderColor: `${colorTheme.textColor}26` }}
              />
          }

          <Text
            style={{
              color: `${colorTheme.headerTextColor}99`,
              width: "100%",
              textAlign: "left",
              fontSize: 14,
            }}
          >
            If you are having trouble connecting to the module, actuating the retractor button will wake the module for 5 minutes, making establishing a connection easier.
          </Text>
        </>
      }
    />
  )
}